import {
  CommandLogEntry,
  ComputedMetrics,
  HabitCompletionTier,
  StateLedger,
} from '../types/override';
import { computeMetrics, formatRand, round2 } from './calculations';
import {
  computeHabitSummary,
  FLOOR_XP,
  FULL_XP,
  getHabitStreak,
  getLocalDateKey,
} from './habits';
import {
  assignTriggerReplacement,
  generateRelapseRootCausePatches,
  getNeuralStage,
  PATTERN_INTERRUPTS,
} from './protocols';

function formatWaterfallBullets(metrics: ComputedMetrics): string[] {
  if (metrics.waterfall.length === 0) {
    return ['No active vape loans configured in ledger. Add a loan in Debt Avalanche to track payoff.'];
  }
  return metrics.waterfall.map((loan, idx) => {
    const label =
      loan.status === 'NEUTRALIZED'
        ? 'NEUTRALIZED'
        : loan.status === 'ACTIVE_TARGET'
        ? 'ACTIVE AVALANCHE TARGET'
        : 'QUEUED';
    return `Priority ${idx + 1} · ${loan.lender} (${loan.apr.toFixed(
      1
    )}% APR) — ${label}: ${formatRand(loan.totalNeutralized)} neutralized of ${formatRand(
      loan.initialBalance
    )} (${loan.pctNeutralized.toFixed(2)}%) · Remaining: ${formatRand(
      loan.remainingBalance
    )}`;
  });
}

function parseTimestampArg(arg: string): Date | null {
  const trimmed = arg.trim();
  if (!trimmed) return new Date();
  const normalized = trimmed.includes('T')
    ? trimmed
    : trimmed.replace(' ', 'T');
  const parsed = new Date(normalized);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function executeCommand(
  rawInput: string,
  currentLedger: StateLedger,
  interruptIndexOffset: number = 0
): { nextLedger: StateLedger; entry: CommandLogEntry } {
  const trimmed = rawInput.trim();
  const now = new Date();
  const id = `cmd-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`;

  const lower = trimmed.toLowerCase();

  // Natural language boredom / craving routing per Protocol 2
  const isNaturalUrge =
    !trimmed.startsWith('/') &&
    (lower.includes('bored') ||
      lower.includes('crav') ||
      lower.includes('urge') ||
      lower.includes('restless') ||
      lower.includes('tempt') ||
      lower.includes('want a hit') ||
      lower.includes('want to vape'));

  if (lower.startsWith('/bored') || lower.startsWith('/urge') || lower.startsWith('/craving') || isNaturalUrge) {
    const nextLedger: StateLedger = {
      ...currentLedger,
      urgesDefeated: currentLedger.urgesDefeated + 1,
      lastUpdated: now.toISOString(),
    };
    const metrics = computeMetrics(nextLedger, now);
    const interrupt =
      PATTERN_INTERRUPTS[
        (nextLedger.urgesDefeated + interruptIndexOffset) % PATTERN_INTERRUPTS.length
      ];

    const entry: CommandLogEntry = {
      id,
      timestamp: now.toISOString(),
      rawCommand: trimmed || '/bored',
      commandType: 'bored',
      headline: `60-Second Pattern Interrupt Deployed: ${interrupt.title}`,
      metricsSnapshot: metrics,
      waterfallBullets: formatWaterfallBullets(metrics),
      interruptDeployed: interrupt,
      tacticalBrief: [
        `60-SECOND INTERRUPT: ${interrupt.protocol}`,
        `REAL-TIME COST OF CAVING: Spending ${formatRand(
          metrics.costOfCavingRands
        )} on one unit right now adds +${metrics.costOfCavingDays.toFixed(
          2
        )} days back onto your debt sentence and resets your ${metrics.formattedTimeClean} clean streak.`,
        `3-MINUTE WAVE RULE: Neurological craving peak lasts under 180 seconds. Execute the physical interrupt above and stay away from payment apps until the 3-minute wave decays.`,
      ],
      ledgerSnapshot: nextLedger,
    };
    return { nextLedger, entry };
  }

  if (lower.startsWith('/habit')) {
    const arg = trimmed.slice('/habit'.length).trim();
    const todayKey = getLocalDateKey(now);
    const habits = currentLedger.habits || [];

    if (habits.length === 0) {
      const metrics = computeMetrics(currentLedger, now);
      return {
        nextLedger: currentLedger,
        entry: {
          id,
          timestamp: now.toISOString(),
          rawCommand: trimmed,
          commandType: 'error',
          headline: 'No habits configured in Habit & Dopamine Rebuilder',
          metricsSnapshot: metrics,
          waterfallBullets: formatWaterfallBullets(metrics),
          tacticalBrief: [
            'Add a Zero-Dread habit inside the Habit & Dopamine Rebuilder view first.',
          ],
          ledgerSnapshot: currentLedger,
        },
      };
    }

    const wantsFull = /\bfull\b/i.test(arg);
    const wantsFloor = /\bfloor\b/i.test(arg);
    const query = arg.replace(/\b(full|floor)\b/gi, '').trim().toLowerCase();

    let targetHabit = query
      ? habits.find((h) => h.title.toLowerCase().includes(query))
      : habits.find((h) => !h.completions[todayKey]) || habits[0];

    if (!targetHabit) {
      const metrics = computeMetrics(currentLedger, now);
      return {
        nextLedger: currentLedger,
        entry: {
          id,
          timestamp: now.toISOString(),
          rawCommand: trimmed,
          commandType: 'error',
          headline: `No habit matched "${query}"`,
          metricsSnapshot: metrics,
          waterfallBullets: formatWaterfallBullets(metrics),
          tacticalBrief: [
            `Available habits: ${habits.map((h) => h.title).join(', ')}`,
          ],
          ledgerSnapshot: currentLedger,
        },
      };
    }

    const existingTier = targetHabit.completions[todayKey];
    const nextTier: HabitCompletionTier = wantsFull
      ? 'full'
      : wantsFloor
      ? 'floor'
      : existingTier === 'floor'
      ? 'full'
      : 'floor';

    const updatedHabits = habits.map((h) =>
      h.id === targetHabit!.id
        ? {
            ...h,
            completions: {
              ...h.completions,
              [todayKey]: nextTier,
            },
          }
        : h
    );

    const nextLedger: StateLedger = {
      ...currentLedger,
      habits: updatedHabits,
      lastUpdated: now.toISOString(),
    };

    const updatedTarget = updatedHabits.find((h) => h.id === targetHabit!.id)!;
    const habitStreak = getHabitStreak(updatedTarget, now);
    const habitSummary = computeHabitSummary(updatedHabits, now);
    const xpEarned = nextTier === 'full' ? FULL_XP : FLOOR_XP;
    const metrics = computeMetrics(nextLedger, now);

    return {
      nextLedger,
      entry: {
        id,
        timestamp: now.toISOString(),
        rawCommand: trimmed,
        commandType: 'habit',
        headline: `Habit Logged [${nextTier.toUpperCase()}]: ${updatedTarget.title} (+${xpEarned} Dopamine XP)`,
        metricsSnapshot: metrics,
        waterfallBullets: formatWaterfallBullets(metrics),
        tacticalBrief: [
          `EXECUTION (${updatedTarget.anchor}): ${
            nextTier === 'full'
              ? updatedTarget.fullDescription
              : updatedTarget.floorDescription
          } checked off.`,
          `DOPAMINE REBUILDER SCORE: ${habitSummary.dailyXp} / ${habitSummary.maxDailyXp} XP today · Habit streak: ${habitStreak}d · Overall daily streak: ${habitSummary.dailyStreak}d.`,
          `ANTI-DRAG PRINCIPLE: Zero-Dread Floor completion keeps neural momentum intact even on low-energy detox days.`,
        ],
        ledgerSnapshot: nextLedger,
      },
    };
  }

  if (lower.startsWith('/status')) {
    const arg = trimmed.slice('/status'.length).trim();
    const refDate = parseTimestampArg(arg);
    if (!refDate) {
      const metrics = computeMetrics(currentLedger, now);
      return {
        nextLedger: currentLedger,
        entry: {
          id,
          timestamp: now.toISOString(),
          rawCommand: trimmed,
          commandType: 'error',
          headline: 'Invalid timestamp format in /status command',
          metricsSnapshot: metrics,
          waterfallBullets: formatWaterfallBullets(metrics),
          tacticalBrief: [
            `Could not parse "${arg}". Use ISO or standard date/time such as: /status 2026-12-03 14:30`,
          ],
          ledgerSnapshot: currentLedger,
        },
      };
    }

    const metrics = computeMetrics(currentLedger, refDate);
    const stage = getNeuralStage(metrics.hoursClean);

    return {
      nextLedger: currentLedger,
      entry: {
        id,
        timestamp: now.toISOString(),
        rawCommand: trimmed,
        commandType: 'status',
        headline: `Status Telemetry · ${stage.title}`,
        metricsSnapshot: metrics,
        waterfallBullets: formatWaterfallBullets(metrics),
        tacticalBrief: [
          `RECEPTOR STATE (${metrics.hoursClean.toFixed(2)}h clean): ${stage.receptorState}`,
          `DOPAMINE & WFH PROFILE: ${stage.dopamineStatus} Risk: ${stage.wfhRiskProfile}`,
          `CONCRETE DESK ACTION: ${stage.deskAction}`,
        ],
        ledgerSnapshot: currentLedger,
      },
    };
  }

  if (lower.startsWith('/pay')) {
    const rest = trimmed.slice('/pay'.length).trim();
    const match = rest.match(/^r?\s*(\d+(?:[.,]\d{1,2})?)\s*(.*)$/i);
    if (!match) {
      const metrics = computeMetrics(currentLedger, now);
      return {
        nextLedger: currentLedger,
        entry: {
          id,
          timestamp: now.toISOString(),
          rawCommand: trimmed,
          commandType: 'error',
          headline: 'Invalid /pay syntax',
          metricsSnapshot: metrics,
          waterfallBullets: formatWaterfallBullets(metrics),
          tacticalBrief: [
            'Expected format: /pay [amount] [lender]. Example: /pay 450 Capitec',
          ],
          ledgerSnapshot: currentLedger,
        },
      };
    }

    const amount = round2(parseFloat(match[1].replace(',', '.')));
    const lenderQuery = match[2].trim().toLowerCase();

    if (!Number.isFinite(amount) || amount <= 0) {
      const metrics = computeMetrics(currentLedger, now);
      return {
        nextLedger: currentLedger,
        entry: {
          id,
          timestamp: now.toISOString(),
          rawCommand: trimmed,
          commandType: 'error',
          headline: 'Payment amount must be greater than R 0.00',
          metricsSnapshot: metrics,
          waterfallBullets: formatWaterfallBullets(metrics),
          tacticalBrief: ['Provide a valid positive Rand amount, e.g. /pay 300 Capitec'],
          ledgerSnapshot: currentLedger,
        },
      };
    }

    const beforeMetrics = computeMetrics(currentLedger, now);

    // Match lender by name or fallback to highest-APR active target
    let targetLoan = currentLedger.loans.find(
      (l) => lenderQuery && l.lender.toLowerCase().includes(lenderQuery)
    );
    if (!targetLoan) {
      const activeTarget = beforeMetrics.waterfall.find(
        (w) => w.status === 'ACTIVE_TARGET'
      );
      targetLoan =
        currentLedger.loans.find((l) => l.id === activeTarget?.id) ||
        currentLedger.loans[0];
    }

    if (!targetLoan) {
      return {
        nextLedger: currentLedger,
        entry: {
          id,
          timestamp: now.toISOString(),
          rawCommand: trimmed,
          commandType: 'error',
          headline: 'No loans available in ledger',
          metricsSnapshot: beforeMetrics,
          waterfallBullets: formatWaterfallBullets(beforeMetrics),
          tacticalBrief: ['Add a vape loan in Debt Avalanche before logging payments.'],
          ledgerSnapshot: currentLedger,
        },
      };
    }

    const updatedLoans = currentLedger.loans.map((l) =>
      l.id === targetLoan!.id
        ? { ...l, directPayments: round2(l.directPayments + amount) }
        : l
    );

    const nextLedger: StateLedger = {
      ...currentLedger,
      loans: updatedLoans,
      manualPayments: [
        {
          id: `pay-${now.getTime()}`,
          timestamp: now.toISOString(),
          lender: targetLoan.lender,
          loanId: targetLoan.id,
          amount,
          note: lenderQuery ? `Matched "${match[2].trim()}"` : 'Auto-routed to Priority 1 Avalanche target',
        },
        ...currentLedger.manualPayments,
      ],
      lastUpdated: now.toISOString(),
    };

    const afterMetrics = computeMetrics(nextLedger, now);
    const daysShaved = round2(
      Math.max(0, beforeMetrics.projectedDebtFreeDays - afterMetrics.projectedDebtFreeDays)
    );
    const stage = getNeuralStage(afterMetrics.hoursClean);

    return {
      nextLedger,
      entry: {
        id,
        timestamp: now.toISOString(),
        rawCommand: trimmed,
        commandType: 'pay',
        headline: `Transfer Logged: ${formatRand(amount)} -> ${targetLoan.lender}`,
        metricsSnapshot: afterMetrics,
        waterfallBullets: formatWaterfallBullets(afterMetrics),
        tacticalBrief: [
          `DEBT SENTENCE REDUCED: ${formatRand(amount)} applied directly to ${targetLoan.lender}, shaving ${daysShaved.toFixed(
            2
          )} days off your debt-free timeline.`,
          `DOPAMINE REWIRING: Redirecting physical cash into lender payoff replaces chemical reward loops with tangible net-worth recovery.`,
          `NEXT DESK ACTION (${stage.title}): ${stage.deskAction}`,
        ],
        ledgerSnapshot: nextLedger,
      },
    };
  }

  if (lower.startsWith('/trigger')) {
    const desc = trimmed.slice('/trigger'.length).trim();
    if (!desc) {
      const metrics = computeMetrics(currentLedger, now);
      return {
        nextLedger: currentLedger,
        entry: {
          id,
          timestamp: now.toISOString(),
          rawCommand: trimmed,
          commandType: 'error',
          headline: 'Missing trigger description',
          metricsSnapshot: metrics,
          waterfallBullets: formatWaterfallBullets(metrics),
          tacticalBrief: [
            'Specify what sparked the urge. Example: /trigger waiting for Docker build',
          ],
          ledgerSnapshot: currentLedger,
        },
      };
    }

    const { replacement, category } = assignTriggerReplacement(desc);
    const nextLedger: StateLedger = {
      ...currentLedger,
      loggedTriggers: [
        {
          id: `trig-${now.getTime()}`,
          timestamp: now.toISOString(),
          description: desc,
          assignedReplacement: replacement,
          category,
          counteredCount: 1,
        },
        ...currentLedger.loggedTriggers,
      ],
      lastUpdated: now.toISOString(),
    };

    const metrics = computeMetrics(nextLedger, now);
    return {
      nextLedger,
      entry: {
        id,
        timestamp: now.toISOString(),
        rawCommand: trimmed,
        commandType: 'trigger',
        headline: `WFH Trigger Mapped [${category.toUpperCase()}]: "${desc}"`,
        metricsSnapshot: metrics,
        waterfallBullets: formatWaterfallBullets(metrics),
        tacticalBrief: [
          `CUE IDENTIFIED: "${desc}" logged under ${category} micro-boredom/transition classification.`,
          `PERMANENT PHYSICAL REPLACEMENT: ${replacement}`,
          `NEURO-HABIT RULE: Never fight a motor cue with willpower alone—execute the physical replacement within 5 seconds of recognizing the cue.`,
        ],
        ledgerSnapshot: nextLedger,
      },
    };
  }

  if (lower.startsWith('/relapse')) {
    const rest = trimmed.slice('/relapse'.length).trim();
    const match = rest.match(/^r?\s*(\d+(?:[.,]\d{1,2})?)/i);
    const amountSpent = match
      ? round2(parseFloat(match[1].replace(',', '.')))
      : round2(currentLedger.unitRelapseCost);

    const beforeMetrics = computeMetrics(currentLedger, now);
    const daysAdded =
      beforeMetrics.dailyBurnRate > 0
        ? round2(
            (beforeMetrics.grossVapeCashSaved + amountSpent) /
              beforeMetrics.dailyBurnRate
          )
        : 0;
    const patches = generateRelapseRootCausePatches(
      amountSpent,
      currentLedger.unitRelapseCost
    );

    const nextLedger: StateLedger = {
      ...currentLedger,
      quitTimestamp: now.toISOString(),
      currentStreakStart: now.toISOString(),
      relapses: [
        {
          id: `rel-${now.getTime()}`,
          timestamp: now.toISOString(),
          amountSpent,
          hoursBeforeReset: beforeMetrics.hoursClean,
          daysAdded,
          rootCausePatches: patches,
        },
        ...currentLedger.relapses,
      ],
      lastUpdated: now.toISOString(),
    };

    const afterMetrics = computeMetrics(nextLedger, now);
    return {
      nextLedger,
      entry: {
        id,
        timestamp: now.toISOString(),
        rawCommand: trimmed,
        commandType: 'relapse',
        headline: `Clean Timer Reset · ${formatRand(amountSpent)} Relapse Leak Logged`,
        metricsSnapshot: afterMetrics,
        waterfallBullets: formatWaterfallBullets(afterMetrics),
        tacticalBrief: patches,
        ledgerSnapshot: nextLedger,
      },
    };
  }

  // /help or unrecognized command
  const metrics = computeMetrics(currentLedger, now);
  const isHelp = lower === '/help' || lower === 'help';
  return {
    nextLedger: currentLedger,
    entry: {
      id,
      timestamp: now.toISOString(),
      rawCommand: trimmed,
      commandType: isHelp ? 'help' : 'error',
      headline: isHelp
        ? 'OVERRIDE-01 Command Reference'
        : `Unrecognized Command: "${trimmed}"`,
      metricsSnapshot: metrics,
      waterfallBullets: formatWaterfallBullets(metrics),
      tacticalBrief: [
        '/status [YYYY-MM-DD HH:mm] -> Full Recovery & Debt Waterfall Scorecard + physiological stage brief.',
        '/bored or /urge -> Emergency 60-second WFH pattern interrupt + 180s wave rule + real-time cost of caving.',
        '/habit [name] [floor|full] -> Complete a Zero-Dread habit for today and earn Dopamine XP.',
        '/pay [amount] [lender] -> Log manual Rand transfer to a loan and recalculate debt-free date.',
        '/trigger [description] -> Log a WFH desk trigger and assign a permanent physical replacement.',
        '/relapse [amount spent] -> Zero-shame data reset: reset timer, log spend leak, and generate 3-bullet root-cause patch.',
      ],
      ledgerSnapshot: currentLedger,
    },
  };
}
