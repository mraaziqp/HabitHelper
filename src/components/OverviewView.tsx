import { useState } from 'react';
import {
  ArrowRight,
  Brain,
  Check,
  Flame,
  Landmark,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  AppView,
  ComputedMetrics,
  HabitCompletionTier,
  StateLedger,
} from '../types/override';
import { formatRand, round2 } from '../engine/calculations';
import { getNeuralStage } from '../engine/protocols';
import { computeHabitSummary, FLOOR_XP, FULL_XP } from '../engine/habits';

interface OverviewViewProps {
  ledger: StateLedger;
  metrics: ComputedMetrics;
  onOpenInterrupt: () => void;
  onNavigate: (view: AppView) => void;
  onQuickPay: (amount: number, lender: string) => void;
  onQuickTrigger: (description: string) => void;
  onSetHabitCompletion: (
    habitId: string,
    tier: HabitCompletionTier | null
  ) => void;
}

export function OverviewView({
  ledger,
  metrics,
  onOpenInterrupt,
  onNavigate,
  onQuickPay,
  onQuickTrigger,
  onSetHabitCompletion,
}: OverviewViewProps) {
  const stage = getNeuralStage(metrics.hoursClean);
  const habitSummary = computeHabitSummary(ledger.habits || []);

  const [transferPopoverOpen, setTransferPopoverOpen] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('250');
  const [triggerText, setTriggerText] = useState('');

  const activeTarget =
    metrics.waterfall.find((w) => w.status === 'ACTIVE_TARGET') ||
    metrics.waterfall[0];

  const debtFreeDateDisplay =
    metrics.remainingVapeDebt <= 0
      ? 'Achieved (R 0.00)'
      : new Date(metrics.projectedDebtFreeDate).toLocaleDateString('en-ZA', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });

  const handleOpenQuickTransfer = () => {
    const suggested =
      metrics.grossVapeCashSaved >= 10
        ? round2(metrics.grossVapeCashSaved)
        : round2(metrics.dailyBurnRate || 100);
    setTransferAmount(String(suggested));
    setTransferPopoverOpen((prev) => !prev);
  };

  const handleConfirmQuickTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const num = round2(parseFloat(transferAmount));
    if (!Number.isFinite(num) || num <= 0 || !activeTarget) return;
    onQuickPay(num, activeTarget.lender);
    setTransferPopoverOpen(false);
    setTransferSuccess(`${formatRand(num)} -> ${activeTarget.lender}`);
    window.setTimeout(() => setTransferSuccess(null), 2600);
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = round2(parseFloat(payAmount));
    if (!Number.isFinite(num) || num <= 0 || !activeTarget) return;
    onQuickPay(num, activeTarget.lender);
    setPayAmount('');
  };

  const handleTriggerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!triggerText.trim()) return;
    onQuickTrigger(triggerText.trim());
    setTriggerText('');
  };

  return (
    <div className="space-y-8">
      {/* 4-Column KPI Strip */}
      <section aria-label="Primary recovery metrics" className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
            <div className="text-xs text-slate-400">Time Clean</div>
            <div className="mt-2 font-mono text-2xl font-bold text-slate-50 tabular-nums">
              {metrics.formattedTimeClean}
            </div>
            <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
              {metrics.hoursClean.toFixed(2)} hours · {metrics.daysClean.toFixed(2)} days
            </div>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Cash Saved</span>
                {activeTarget && (
                  <button
                    type="button"
                    onClick={handleOpenQuickTransfer}
                    className="px-2.5 py-1 text-xs font-medium text-blue-300 bg-blue-950/60 hover:bg-blue-900/60 border border-blue-800/60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Log Debt Transfer
                  </button>
                )}
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {formatRand(metrics.grossVapeCashSaved)}
              </div>
              <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
                {formatRand(metrics.netDebtRecovered)} total recovered (incl. EFTs)
              </div>
            </div>

            {transferSuccess && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-emerald-400">
                <Check className="w-3.5 h-3.5" />
                Recorded {transferSuccess}
              </div>
            )}
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
            <div className="text-xs text-slate-400">Vape Units Avoided</div>
            <div className="mt-2 font-mono text-2xl font-bold text-slate-50 tabular-nums">
              {metrics.vapeUnitsAvoided.toFixed(1)} units
            </div>
            <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
              At {formatRand(ledger.unitRelapseCost)} / unit ·{' '}
              {formatRand(metrics.annualInterestSaved)}/yr interest bleed stopped
            </div>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
            <div className="text-xs text-slate-400">Remaining Vape Debt</div>
            <div className="mt-2 font-mono text-2xl font-bold text-slate-50 tabular-nums">
              {formatRand(metrics.remainingVapeDebt)}
            </div>
            <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
              {metrics.recoveryProgressPct.toFixed(2)}% wiped ·{' '}
              {metrics.projectedDebtFreeDays.toFixed(2)}d to R 0.00 ({debtFreeDateDisplay})
            </div>
          </div>
        </div>

        {/* One-Click EFT Confirmation Bar */}
        {transferPopoverOpen && activeTarget && (
          <form
            onSubmit={handleConfirmQuickTransfer}
            className="bg-[#111827] border border-blue-800/70 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="text-xs text-slate-200">
              Record actual EFT transfer against Priority 1 target:{' '}
              <span className="font-semibold text-blue-300">
                {activeTarget.lender}
              </span>{' '}
              ({formatRand(activeTarget.remainingBalance)} remaining)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-1.5">
                <span className="font-mono text-xs text-slate-400">R</span>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  aria-label="EFT transfer amount in Rand"
                  className="w-28 bg-transparent font-mono text-sm text-slate-100 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Confirm EFT
              </button>
              <button
                type="button"
                onClick={() => setTransferPopoverOpen(false)}
                className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Command Dashboard Table */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              Command Dashboard
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              Burn Rate: {formatRand(ledger.weeklyVapeSpend)}/wk ·{' '}
              {formatRand(metrics.dailyBurnRate)}/day ·{' '}
              {formatRand(metrics.hourlyBurnRate)}/hr · Interest Accrued Saved:{' '}
              {formatRand(metrics.accruedInterestSaved)}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenInterrupt}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            Trigger Boredom Override
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#0E1420]">
                <th className="py-3 px-6 whitespace-nowrap">Time Clean</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Cash Saved</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Units Avoided</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Debt Remaining</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">% Debt Wiped Out</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Days Until R0 Debt</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-sm text-slate-100">
                <td className="py-4 px-6 font-mono font-medium tabular-nums whitespace-nowrap">
                  {metrics.formattedTimeClean}
                </td>
                <td className="py-4 px-4 text-right font-mono font-medium text-emerald-400 tabular-nums whitespace-nowrap">
                  {formatRand(metrics.grossVapeCashSaved)}
                </td>
                <td className="py-4 px-4 text-right font-mono font-medium text-slate-200 tabular-nums whitespace-nowrap">
                  {metrics.vapeUnitsAvoided.toFixed(1)}
                </td>
                <td className="py-4 px-4 text-right font-mono font-medium tabular-nums whitespace-nowrap">
                  {formatRand(metrics.remainingVapeDebt)}
                </td>
                <td className="py-4 px-4 text-right font-mono font-medium text-blue-400 tabular-nums whitespace-nowrap">
                  {metrics.recoveryProgressPct.toFixed(2)}%
                </td>
                <td className="py-4 px-6 text-right font-mono font-medium tabular-nums whitespace-nowrap">
                  {metrics.projectedDebtFreeDays.toFixed(2)} days
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Daily Dopamine Score & Zero-Dread Habit Rebuilder Widget */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Zap className="w-4 h-4 text-blue-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-50">
                Daily Dopamine Score &amp; Zero-Dread Habits
              </h2>
              <p className="text-xs text-slate-400 tabular-nums">
                Score today: {habitSummary.dailyXp} / {habitSummary.maxDailyXp} XP ·
                Habit Streak: {habitSummary.dailyStreak}d ·{' '}
                {habitSummary.totalCompletedToday} of {habitSummary.totalHabits} cleared
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('habits')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Habit Rebuilder
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {(ledger.habits || []).length === 0 ? (
          <div className="p-6 text-sm text-slate-400 flex items-center justify-between gap-4">
            <span>No daily habits configured yet.</span>
            <button
              type="button"
              onClick={() => onNavigate('habits')}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
            >
              Add Habit
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {(ledger.habits || []).map((habit) => {
              const tier = habit.completions[habitSummary.todayKey];
              return (
                <div
                  key={habit.id}
                  className="px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">
                      {habit.anchor}
                      {tier && (
                        <span className="text-emerald-400">
                          {' '}
                          · {tier === 'full' ? `Full (+${FULL_XP} XP)` : `Floor (+${FLOOR_XP} XP)`}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-medium text-slate-100 truncate">
                      {habit.title}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSetHabitCompletion(
                          habit.id,
                          tier === 'floor' ? null : 'floor'
                        )
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        tier === 'floor'
                          ? 'bg-emerald-950/50 border-emerald-700 text-emerald-300'
                          : 'bg-[#0B0F17] border-slate-700 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      Floor: {habit.floorDescription}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetHabitCompletion(
                          habit.id,
                          tier === 'full' ? null : 'full'
                        )
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        tier === 'full'
                          ? 'bg-blue-950/50 border-blue-600 text-blue-200'
                          : 'bg-[#0B0F17] border-slate-700 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      Full: {habit.fullDescription}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2-Column Split: Debt Waterfall + Neurological & WFH Tactical Brief */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Debt Avalanche Waterfall */}
        <section className="xl:col-span-7 bg-[#111827] border border-slate-800 rounded-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Landmark className="w-4 h-4 text-slate-400" />
                <h2 className="font-display text-base font-semibold text-slate-50">
                  Debt Waterfall Status
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('debt')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage Loans
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {metrics.waterfall.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-slate-400">
                  No vape-related loans configured yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('debt')}
                  className="mt-3 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
                >
                  Add First Loan
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {metrics.waterfall.map((loan, index) => (
                  <div key={loan.id} className="px-6 py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-medium text-slate-100">
                          {index + 1}. {loan.lender}
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">
                          {loan.apr.toFixed(1)}% APR ·{' '}
                          {loan.status === 'NEUTRALIZED'
                            ? 'Neutralized'
                            : loan.status === 'ACTIVE_TARGET'
                            ? 'Active Avalanche Target'
                            : 'Queued'}
                          {' · '}
                          {formatRand(loan.annualInterestSaved)}/yr interest avoided
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                          {formatRand(loan.remainingBalance)} left
                        </div>
                        <div className="font-mono text-xs text-emerald-400 tabular-nums">
                          {formatRand(loan.totalNeutralized)} neutralized ({loan.pctNeutralized.toFixed(2)}%)
                        </div>
                      </div>
                    </div>

                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          loan.status === 'NEUTRALIZED'
                            ? 'bg-emerald-500'
                            : loan.status === 'ACTIVE_TARGET'
                            ? 'bg-blue-500'
                            : 'bg-slate-600'
                        }`}
                        style={{ width: `${loan.pctNeutralized}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {activeTarget && (
            <form
              onSubmit={handlePaySubmit}
              className="px-6 py-4 border-t border-slate-800 bg-[#0E1420] flex flex-wrap items-center gap-3"
            >
              <span className="text-xs text-slate-400 whitespace-nowrap">
                Quick Pay ({activeTarget.lender}):
              </span>
              <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                <span className="font-mono text-xs text-slate-400">R</span>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="250.00"
                  aria-label="Manual payment amount in Rand"
                  className="w-full px-3 py-1.5 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Log Payment
              </button>
            </form>
          )}
        </section>

        {/* Neurological & WFH Tactical Brief */}
        <section className="xl:col-span-5 bg-[#111827] border border-slate-800 rounded-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Brain className="w-4 h-4 text-slate-400" />
                <h2 className="font-display text-base font-semibold text-slate-50">
                  Neurological &amp; WFH Brief
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {metrics.hoursClean.toFixed(1)}h mark
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  {stage.title}
                </div>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  {stage.receptorState}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <div className="text-xs font-medium text-slate-400">
                  Dopamine &amp; WFH Risk
                </div>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  {stage.dopamineStatus} {stage.wfhRiskProfile}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <div className="text-xs font-medium text-emerald-400">
                  Concrete Desk Action
                </div>
                <p className="mt-1 text-sm text-slate-100 leading-relaxed">
                  {stage.deskAction}
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleTriggerSubmit}
            className="px-6 py-4 border-t border-slate-800 bg-[#0E1420] flex flex-wrap items-center gap-2"
          >
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <input
              type="text"
              value={triggerText}
              onChange={(e) => setTriggerText(e.target.value)}
              placeholder="Log WFH trigger (e.g. waiting on build)..."
              aria-label="Describe work-from-home trigger"
              className="flex-1 min-w-[180px] px-3 py-1.5 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Assign Counter
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
