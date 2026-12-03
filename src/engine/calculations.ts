import {
  ComputedMetrics,
  LoanWaterfallStatus,
  StateLedger,
} from '../types/override';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatRand(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `R ${safe.toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDuration(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
}

export function computeMetrics(
  ledger: StateLedger,
  referenceDate: Date = new Date()
): ComputedMetrics {
  const quitMs = new Date(ledger.quitTimestamp).getTime();
  const refMs = referenceDate.getTime();
  const elapsedMs = Math.max(0, refMs - (Number.isNaN(quitMs) ? refMs : quitMs));
  const hoursClean = elapsedMs / 3_600_000;
  const daysClean = hoursClean / 24;

  const weeklySpend = Math.max(0, ledger.weeklyVapeSpend);
  const dailyBurnRate = weeklySpend / 7;
  const hourlyBurnRate = dailyBurnRate / 24;

  const grossVapeCashSaved = hoursClean * hourlyBurnRate;
  const manualExtraDebtPayments = ledger.loans.reduce(
    (sum, loan) => sum + Math.max(0, loan.directPayments),
    0
  );
  const relapseSpendTotal = ledger.relapses.reduce(
    (sum, rel) => sum + Math.max(0, rel.amountSpent),
    0
  );

  const initialTotalDebt = ledger.loans.reduce(
    (sum, loan) => sum + Math.max(0, loan.initialBalance),
    0
  );
  // Any relapse expenditure extends total vape debt liability if unrecovered
  const effectiveTotalDebt = initialTotalDebt + relapseSpendTotal;

  const netDebtRecovered = grossVapeCashSaved + manualExtraDebtPayments;
  const remainingVapeDebt = Math.max(0, effectiveTotalDebt - netDebtRecovered);

  const recoveryProgressPct =
    effectiveTotalDebt <= 0
      ? 100
      : Math.min(100, (netDebtRecovered / effectiveTotalDebt) * 100);

  const projectedDebtFreeDays =
    dailyBurnRate <= 0
      ? remainingVapeDebt > 0
        ? 9999
        : 0
      : remainingVapeDebt / dailyBurnRate;

  const projectedDebtFreeDate = new Date(
    refMs + projectedDebtFreeDays * 86_400_000
  ).toISOString();

  // Debt Avalanche Waterfall: explicit priority ascending (if defined) then highest APR first
  const sortedLoans = [...ledger.loans].sort((a, b) => {
    const pA = typeof a.priority === 'number' ? a.priority : 999;
    const pB = typeof b.priority === 'number' ? b.priority : 999;
    if (pA !== pB) return pA - pB;
    if (b.apr !== a.apr) return b.apr - a.apr;
    return b.initialBalance - a.initialBalance;
  });

  // Available virtual saved cash to cascade across remaining balances after direct payments
  // If relapse spend occurred, it absorbs/delays virtual saved cash before loans neutralize
  let cascadePool = Math.max(0, grossVapeCashSaved - relapseSpendTotal);
  let activeTargetAssigned = false;

  const waterfall: LoanWaterfallStatus[] = sortedLoans.map((loan, index) => {
    const afterDirect = Math.max(0, loan.initialBalance - loan.directPayments);
    const avalancheCashApplied = Math.min(afterDirect, cascadePool);
    cascadePool = Math.max(0, cascadePool - avalancheCashApplied);

    const totalNeutralized = loan.directPayments + avalancheCashApplied;
    const remainingBalance = Math.max(0, loan.initialBalance - totalNeutralized);
    const pctNeutralized =
      loan.initialBalance <= 0
        ? 100
        : Math.min(100, (totalNeutralized / loan.initialBalance) * 100);
    const annualInterestSaved = totalNeutralized * (Math.max(0, loan.apr) / 100);

    let status: LoanWaterfallStatus['status'] = 'QUEUED';
    if (remainingBalance <= 0.009) {
      status = 'NEUTRALIZED';
    } else if (!activeTargetAssigned) {
      status = 'ACTIVE_TARGET';
      activeTargetAssigned = true;
    }

    return {
      id: loan.id,
      lender: loan.lender,
      apr: loan.apr,
      priority: typeof loan.priority === 'number' ? loan.priority : index + 1,
      initialBalance: round2(loan.initialBalance),
      directPayments: round2(loan.directPayments),
      avalancheCashApplied: round2(avalancheCashApplied),
      totalNeutralized: round2(totalNeutralized),
      remainingBalance: round2(remainingBalance),
      pctNeutralized: round2(pctNeutralized),
      annualInterestSaved: round2(annualInterestSaved),
      status,
    };
  });

  const unitCost = Math.max(0, ledger.unitRelapseCost);
  const vapeUnitsAvoided =
    unitCost > 0 ? Math.round((grossVapeCashSaved / unitCost) * 10) / 10 : 0;
  const annualInterestSaved = waterfall.reduce(
    (sum, loan) => sum + loan.annualInterestSaved,
    0
  );
  const accruedInterestSaved = annualInterestSaved * (daysClean / 365);
  const costOfCavingDays = dailyBurnRate > 0 ? unitCost / dailyBurnRate : 0;

  return {
    referenceTime: referenceDate.toISOString(),
    elapsedMs,
    hoursClean: round2(hoursClean),
    daysClean: round2(daysClean),
    formattedTimeClean: formatDuration(elapsedMs),
    dailyBurnRate: round2(dailyBurnRate),
    hourlyBurnRate: round2(hourlyBurnRate),
    grossVapeCashSaved: round2(grossVapeCashSaved),
    vapeUnitsAvoided,
    manualExtraDebtPayments: round2(manualExtraDebtPayments),
    relapseSpendTotal: round2(relapseSpendTotal),
    netDebtRecovered: round2(netDebtRecovered),
    initialTotalDebt: round2(initialTotalDebt),
    effectiveTotalDebt: round2(effectiveTotalDebt),
    remainingVapeDebt: round2(remainingVapeDebt),
    recoveryProgressPct: round2(recoveryProgressPct),
    projectedDebtFreeDays: round2(projectedDebtFreeDays),
    projectedDebtFreeDate,
    annualInterestSaved: round2(annualInterestSaved),
    accruedInterestSaved: round2(accruedInterestSaved),
    waterfall,
    costOfCavingRands: round2(unitCost),
    costOfCavingDays: round2(costOfCavingDays),
  };
}
