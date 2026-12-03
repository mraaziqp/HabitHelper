import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ComputedMetrics, StateLedger, VapeLoan } from '../types/override';
import { formatRand, round2 } from '../engine/calculations';

interface DebtAvalancheViewProps {
  ledger: StateLedger;
  metrics: ComputedMetrics;
  onLogPayment: (amount: number, lender: string) => void;
  onAddLoan: (loan: Omit<VapeLoan, 'id'>) => void;
  onRemoveLoan: (loanId: string) => void;
}

export function DebtAvalancheView({
  ledger,
  metrics,
  onLogPayment,
  onAddLoan,
  onRemoveLoan,
}: DebtAvalancheViewProps) {
  const [selectedLender, setSelectedLender] = useState(
    metrics.waterfall[0]?.lender || ''
  );
  const [payAmount, setPayAmount] = useState('');

  const [newLender, setNewLender] = useState('');
  const [newBalance, setNewBalance] = useState('');
  const [newApr, setNewApr] = useState('18');
  const [newNote, setNewNote] = useState('');

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = round2(parseFloat(payAmount));
    if (!Number.isFinite(amount) || amount <= 0) return;
    const target = selectedLender || metrics.waterfall[0]?.lender || '';
    if (!target) return;
    onLogPayment(amount, target);
    setPayAmount('');
  };

  const handleAddLoanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const balance = round2(parseFloat(newBalance));
    const apr = round2(parseFloat(newApr));
    if (!newLender.trim() || !Number.isFinite(balance) || balance <= 0) return;
    onAddLoan({
      lender: newLender.trim(),
      initialBalance: balance,
      apr: Number.isFinite(apr) ? Math.max(0, apr) : 0,
      directPayments: 0,
      priorityNote: newNote.trim() || undefined,
    });
    setNewLender('');
    setNewBalance('');
    setNewApr('18');
    setNewNote('');
  };

  return (
    <div className="space-y-8">
      {/* Top Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Initial Total Debt</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-100 tabular-nums">
            {formatRand(metrics.initialTotalDebt)}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {ledger.loans.length} active facilities
          </div>
        </div>
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Direct Manual Transfers</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {formatRand(metrics.manualExtraDebtPayments)}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            Plus {formatRand(metrics.grossVapeCashSaved)} saved from quitting
          </div>
        </div>
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Remaining Debt Balance</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-blue-400 tabular-nums">
            {formatRand(metrics.remainingVapeDebt)}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {metrics.projectedDebtFreeDays.toFixed(2)} days to R 0.00 at{' '}
            {formatRand(metrics.dailyBurnRate)}/day
          </div>
        </div>
      </div>

      {/* Debt Avalanche Table */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              Debt Avalanche Queue
            </h2>
            <p className="text-xs text-slate-400">
              Automatically ranked highest APR first. Every Rand saved cascades directly into Priority 1.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#0E1420]">
                <th className="py-3 px-6 whitespace-nowrap">Priority &amp; Lender</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">APR</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Initial</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Manual Paid</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Vape Cash Applied</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Remaining</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {metrics.waterfall.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 px-6 text-center text-sm text-slate-400">
                    No loans in ledger. Add your first vape-related credit or loan below.
                  </td>
                </tr>
              ) : (
                metrics.waterfall.map((loan, idx) => (
                  <tr key={loan.id} className="text-sm text-slate-200 hover:bg-slate-800/30">
                    <td className="py-3.5 px-6 font-medium whitespace-nowrap">
                      {idx + 1}. {loan.lender}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {loan.apr.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatRand(loan.initialBalance)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-400 tabular-nums whitespace-nowrap">
                      {formatRand(loan.directPayments)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-blue-400 tabular-nums whitespace-nowrap">
                      {formatRand(loan.avalancheCashApplied)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      {formatRand(loan.remainingBalance)}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          loan.status === 'NEUTRALIZED'
                            ? 'text-emerald-400 font-medium'
                            : loan.status === 'ACTIVE_TARGET'
                            ? 'text-blue-400 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {loan.status === 'NEUTRALIZED'
                          ? 'Neutralized'
                          : loan.status === 'ACTIVE_TARGET'
                          ? 'Active Target'
                          : 'Queued'}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveLoan(loan.id)}
                        aria-label={`Remove ${loan.lender}`}
                        className="p-1.5 text-slate-500 hover:text-red-400 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Log Payment + Add Loan Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handlePaySubmit}
          className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-50">
            Log Manual Debt Transfer
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="pay-lender"
                className="block text-xs text-slate-400 mb-1.5"
              >
                Target Lender
              </label>
              <select
                id="pay-lender"
                value={selectedLender || metrics.waterfall[0]?.lender || ''}
                onChange={(e) => setSelectedLender(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {metrics.waterfall.map((l) => (
                  <option key={l.id} value={l.lender}>
                    {l.lender} ({formatRand(l.remainingBalance)} left)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="pay-amount"
                className="block text-xs text-slate-400 mb-1.5"
              >
                Transfer Amount (ZAR)
              </label>
              <input
                id="pay-amount"
                type="number"
                min="1"
                step="0.01"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="500.00"
                className="w-full px-3 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={ledger.loans.length === 0}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
          >
            Record Transfer
          </button>
        </form>

        <form
          onSubmit={handleAddLoanSubmit}
          className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-50">
            Add Vape-Related Loan or Credit
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label
                htmlFor="loan-name"
                className="block text-xs text-slate-400 mb-1.5"
              >
                Lender Name
              </label>
              <input
                id="loan-name"
                type="text"
                required
                value={newLender}
                onChange={(e) => setNewLender(e.target.value)}
                placeholder="e.g. FNB Overdraft"
                className="w-full px-3 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="loan-balance"
                className="block text-xs text-slate-400 mb-1.5"
              >
                Balance (ZAR)
              </label>
              <input
                id="loan-balance"
                type="number"
                min="1"
                step="0.01"
                required
                value={newBalance}
                onChange={(e) => setNewBalance(e.target.value)}
                placeholder="1500.00"
                className="w-full px-3 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="loan-apr"
                className="block text-xs text-slate-400 mb-1.5"
              >
                Interest % (APR)
              </label>
              <input
                id="loan-apr"
                type="number"
                min="0"
                step="0.1"
                required
                value={newApr}
                onChange={(e) => setNewApr(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Optional note (e.g. Revolving store credit)"
              aria-label="Optional loan note"
              className="flex-1 min-w-[200px] px-3 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Loan
            </button>
          </div>
        </form>
      </div>

      {/* Payment & Relapse Ledger History */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-50">
            Transfer &amp; Relapse Ledger
          </h3>
        </div>
        {ledger.manualPayments.length === 0 && ledger.relapses.length === 0 ? (
          <div className="p-6 text-sm text-slate-400">
            No manual transfers or relapses recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {ledger.manualPayments.map((pay) => (
              <div
                key={pay.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <span className="font-medium text-slate-100">
                    Transfer to {pay.lender}
                  </span>
                  <span className="ml-2 text-xs text-slate-400">
                    · {new Date(pay.timestamp).toLocaleString('en-ZA')}
                    {pay.note ? ` · ${pay.note}` : ''}
                  </span>
                </div>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  -{formatRand(pay.amount)} debt
                </span>
              </div>
            ))}
            {ledger.relapses.map((rel) => (
              <div
                key={rel.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <span className="font-medium text-red-400">
                    Relapse Spend Leak
                  </span>
                  <span className="ml-2 text-xs text-slate-400">
                    · {new Date(rel.timestamp).toLocaleString('en-ZA')} · Reset after{' '}
                    {rel.hoursBeforeReset.toFixed(1)}h
                  </span>
                </div>
                <span className="font-mono font-semibold text-red-400 tabular-nums">
                  +{formatRand(rel.amountSpent)} (+{rel.daysAdded.toFixed(2)} days)
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
