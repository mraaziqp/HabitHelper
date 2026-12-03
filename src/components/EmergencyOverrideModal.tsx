import { useEffect, useState } from 'react';
import { Check, RefreshCw, ShieldAlert, Timer, Wind, X, Zap } from 'lucide-react';
import {
  ComputedMetrics,
  DopamineHabit,
  HabitCompletionTier,
  PatternInterrupt,
} from '../types/override';
import { PATTERN_INTERRUPTS } from '../engine/protocols';
import { formatRand } from '../engine/calculations';
import { FLOOR_XP, FULL_XP, getLocalDateKey } from '../engine/habits';

interface EmergencyOverrideModalProps {
  open: boolean;
  onClose: () => void;
  metrics: ComputedMetrics;
  urgesDefeated: number;
  habits: DopamineHabit[];
  onCompleteDefeat: (interrupt: PatternInterrupt) => void;
  onCompleteMicroHabit: (habitId: string, tier: HabitCompletionTier) => void;
  onQuickLogRelapse: (amount: number) => void;
}

// 12-second Physiological Sigh cycle: 4s Inhale -> 1s Sharp Top-Up Inhale -> 7s Slow Exhale
const CYCLE_SECONDS = 12;
const WAVE_TOTAL_SECONDS = 180;

function getBreathState(elapsedSeconds: number) {
  const pos = elapsedSeconds % CYCLE_SECONDS;
  if (pos < 4) {
    const progress = pos / 4; // 0 -> 1
    return {
      phase: 'Inhale (Nasal)',
      instruction: 'Deep steady inhale through your nose',
      remaining: (4 - pos).toFixed(1),
      scale: 0.62 + progress * 0.28,
      ringColor: '#3B82F6',
    };
  }
  if (pos < 5) {
    const progress = (pos - 4) / 1; // 0 -> 1
    return {
      phase: 'Top-Up Sniff',
      instruction: 'Sharp second inhale to fully expand lungs',
      remaining: (5 - pos).toFixed(1),
      scale: 0.9 + progress * 0.14,
      ringColor: '#F59E0B',
    };
  }
  const progress = (pos - 5) / 7; // 0 -> 1
  return {
    phase: 'Slow Exhale',
    instruction: 'Long controlled exhale through pursed lips',
    remaining: (12 - pos).toFixed(1),
    scale: 1.04 - progress * 0.42,
    ringColor: '#10B981',
  };
}

export function EmergencyOverrideModal({
  open,
  onClose,
  metrics,
  urgesDefeated,
  habits,
  onCompleteDefeat,
  onCompleteMicroHabit,
  onQuickLogRelapse,
}: EmergencyOverrideModalProps) {
  const [interruptIndex, setInterruptIndex] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [microHabitDoneMsg, setMicroHabitDoneMsg] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!open) return;
    setInterruptIndex(Math.floor(Math.random() * PATTERN_INTERRUPTS.length));
    setElapsedMs(0);
    setTimerRunning(true);
    setMicroHabitDoneMsg(null);
  }, [open]);

  useEffect(() => {
    if (!open || !timerRunning) return;
    let last = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      setElapsedMs((prev) => Math.min(WAVE_TOTAL_SECONDS * 1000, prev + delta));
    }, 50);
    return () => window.clearInterval(interval);
  }, [open, timerRunning]);

  if (!open) return null;

  const elapsedSeconds = elapsedMs / 1000;
  const waveSecondsLeft = Math.max(
    0,
    Math.ceil(WAVE_TOTAL_SECONDS - elapsedSeconds)
  );
  const wavePct = Math.min(100, (elapsedSeconds / WAVE_TOTAL_SECONDS) * 100);
  const breath = getBreathState(elapsedSeconds);
  const interrupt =
    PATTERN_INTERRUPTS[interruptIndex % PATTERN_INTERRUPTS.length];

  const todayKey = getLocalDateKey();
  const nextUncompletedFloor = habits.find((h) => !h.completions[todayKey]);
  const nextUpgradableFloor = !nextUncompletedFloor
    ? habits.find((h) => h.completions[todayKey] === 'floor')
    : undefined;

  const handleShuffleAction = () => {
    setInterruptIndex((prev) => {
      if (PATTERN_INTERRUPTS.length <= 1) return 0;
      let next = Math.floor(Math.random() * PATTERN_INTERRUPTS.length);
      if (next === prev) {
        next = (prev + 1) % PATTERN_INTERRUPTS.length;
      }
      return next;
    });
  };

  const handleMicroHabitClick = () => {
    if (nextUncompletedFloor) {
      onCompleteMicroHabit(nextUncompletedFloor.id, 'floor');
      setMicroHabitDoneMsg(
        `Completed Floor Mode: ${nextUncompletedFloor.title} (+${FLOOR_XP} XP, +1 Streak)`
      );
    } else if (nextUpgradableFloor) {
      onCompleteMicroHabit(nextUpgradableFloor.id, 'full');
      setMicroHabitDoneMsg(
        `Upgraded to Full Mode: ${nextUpgradableFloor.title} (+${FULL_XP} XP, +1 Streak)`
      );
    }
  };

  const wavePhaseLabel =
    elapsedSeconds < 60
      ? 'Peak Spike Window (0–60s) · Execute physical interrupt now'
      : elapsedSeconds < 120
      ? 'Crest Phase (60–120s) · Urge plateauing, stay on pacer'
      : waveSecondsLeft > 0
      ? 'Decay Phase (120–180s) · Limbic signal subsiding'
      : '3-Minute Wave Cleared · Receptor spike neutralized';

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - wavePct / 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="override-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#111827] border border-slate-700/80 rounded-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
            <h2
              id="override-modal-title"
              className="font-display text-lg font-semibold text-slate-50"
            >
              Neuro-Reset Engine · 3-Minute Wave Override
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interrupt panel"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Real-time cost of caving */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-slate-800">
            <div>
              <div className="text-xs text-slate-400">
                Real-Time Cost of Caving Now
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-red-400 tabular-nums">
                {formatRand(metrics.costOfCavingRands)}
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                1 disposable / juice unit lost immediately
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">
                Debt Sentence Extension If You Buy
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-amber-400 tabular-nums">
                +{metrics.costOfCavingDays.toFixed(2)} days
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Plus resets {metrics.formattedTimeClean} clean streak
              </div>
            </div>
          </div>

          {/* Animated Physiological Sigh Breathing Pacer synced to 180s Wave */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pb-5 border-b border-slate-800">
            <div className="sm:col-span-5 flex flex-col items-center justify-center py-2">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg
                  className="w-36 h-36 -rotate-90"
                  viewBox="0 0 120 120"
                  aria-hidden="true"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="6"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={breath.ringColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>

                <div
                  className="absolute w-20 h-20 rounded-full flex flex-col items-center justify-center transition-colors duration-200"
                  style={{
                    transform: `scale(${breath.scale})`,
                    backgroundColor: `${breath.ringColor}22`,
                    border: `1.5px solid ${breath.ringColor}`,
                  }}
                >
                  <span className="font-mono text-sm font-bold text-slate-50 tabular-nums">
                    {breath.remaining}s
                  </span>
                </div>
              </div>
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400">
                  <Wind className="w-3.5 h-3.5" />
                  <span>Physiological Sigh Pacer (4s · 1s · 7s)</span>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums">
                  {formatSec(waveSecondsLeft)} left
                </span>
              </div>

              <div className="text-lg font-display font-semibold text-slate-50">
                {breath.phase}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {breath.instruction}. Follow the expanding ring to offload CO2 and quiet limbic urge signals.
              </p>

              <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Timer className="w-3.5 h-3.5 text-slate-500" />
                  {wavePhaseLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="text-blue-400 hover:text-blue-300 font-medium whitespace-nowrap cursor-pointer"
                >
                  {timerRunning ? 'Pause' : 'Resume'}
                </button>
              </div>
            </div>
          </div>

          {/* Randomized WFH Desk Pattern Interrupt Card */}
          <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-amber-400">
                  WFH Desk Pattern Interrupt · {interrupt.deskSetup}
                </div>
                <h3 className="mt-0.5 font-display text-lg font-semibold text-slate-50">
                  {interrupt.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleShuffleAction}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Next Action
              </button>
            </div>

            <p className="text-sm leading-relaxed text-slate-200">
              {interrupt.protocol}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Mechanism: {interrupt.mechanism}
            </p>
          </div>

          {/* Complete a Micro-Habit Instead Quick Action */}
          <div className="bg-[#0E1420] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400">
                <Zap className="w-3.5 h-3.5" />
                <span>Redirect Craving Into Dopamine XP</span>
              </div>
              {microHabitDoneMsg ? (
                <div className="mt-1 text-xs font-medium text-emerald-400">
                  {microHabitDoneMsg}
                </div>
              ) : nextUncompletedFloor ? (
                <div className="mt-1 text-xs text-slate-200">
                  {nextUncompletedFloor.title} · Floor:{' '}
                  <span className="text-slate-400">
                    {nextUncompletedFloor.floorDescription}
                  </span>
                </div>
              ) : nextUpgradableFloor ? (
                <div className="mt-1 text-xs text-slate-200">
                  Upgrade {nextUpgradableFloor.title} to Full:{' '}
                  <span className="text-slate-400">
                    {nextUpgradableFloor.fullDescription}
                  </span>
                </div>
              ) : (
                <div className="mt-1 text-xs text-emerald-400">
                  All daily habits already cleared at Full Mode today.
                </div>
              )}
            </div>

            {(nextUncompletedFloor || nextUpgradableFloor) && (
              <button
                type="button"
                onClick={handleMicroHabitClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                Complete a Micro-Habit Instead
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#0D131F] border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              onQuickLogRelapse(metrics.costOfCavingRands);
              onClose();
            }}
            className="px-3.5 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Log Relapse ({formatRand(metrics.costOfCavingRands)})
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono text-xs text-slate-400 tabular-nums">
              Streak: {urgesDefeated} defeated
            </span>
            <button
              type="button"
              onClick={() => {
                onCompleteDefeat(interrupt);
                onClose();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Urge Defeated (+1 Streak)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
