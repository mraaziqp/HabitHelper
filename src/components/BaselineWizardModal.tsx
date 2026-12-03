import { useEffect, useState } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { StateLedger, VapeLoan } from '../types/override';
import { formatRand, round2 } from '../engine/calculations';
import { createStarterHabits } from '../engine/habits';

interface BaselineWizardModalProps {
  open: boolean;
  onClose: () => void;
  onInitialize: (newLedger: StateLedger) => void;
}

interface DraftLoan {
  id: string;
  lender: string;
  balance: string;
  apr: string;
  priority: string;
}

function toLocalInputToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  // Default to today's date (2026-12-03 or current runtime date) at current HH:mm
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

export function BaselineWizardModal({
  open,
  onClose,
  onInitialize,
}: BaselineWizardModalProps) {
  const [operatorId, setOperatorId] = useState('WFH-OPERATOR-01');
  const [quitLocal, setQuitLocal] = useState(toLocalInputToday);
  const [weeklySpend, setWeeklySpend] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [loans, setLoans] = useState<DraftLoan[]>([
    { id: 'draft-1', lender: '', balance: '', apr: '', priority: '1' },
  ]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setQuitLocal(toLocalInputToday());
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const parsedWeekly = parseFloat(weeklySpend) || 0;
  const dailyPreview = parsedWeekly / 7;

  const handleSetRightNow = () => {
    setQuitLocal(toLocalInputToday());
  };

  const handleAddLoanRow = () => {
    setLoans((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}-${prev.length + 1}`,
        lender: '',
        balance: '',
        apr: '',
        priority: String(prev.length + 1),
      },
    ]);
  };

  const handleRemoveLoanRow = (id: string) => {
    setLoans((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateLoanRow = (
    id: string,
    field: keyof DraftLoan,
    value: string
  ) => {
    setLoans((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleWipeBlank = () => {
    setWeeklySpend('');
    setUnitCost('');
    setLoans([
      { id: `draft-${Date.now()}`, lender: '', balance: '', apr: '', priority: '1' },
    ]);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedQuit = new Date(quitLocal);
    if (Number.isNaN(parsedQuit.getTime())) {
      setError('Enter a valid Quit Timestamp.');
      return;
    }

    const weekly = round2(parseFloat(weeklySpend));
    const unit = round2(parseFloat(unitCost));
    if (!Number.isFinite(weekly) || weekly <= 0) {
      setError('Weekly Vape Spend must be greater than R 0.00.');
      return;
    }
    if (!Number.isFinite(unit) || unit <= 0) {
      setError('Average Cost per Vape/Bottle must be greater than R 0.00.');
      return;
    }

    const validLoans: VapeLoan[] = [];
    for (let i = 0; i < loans.length; i++) {
      const row = loans[i];
      if (!row.lender.trim() && !row.balance.trim()) continue;
      const bal = round2(parseFloat(row.balance));
      const apr = round2(parseFloat(row.apr));
      const pri = parseInt(row.priority, 10);
      if (!row.lender.trim() || !Number.isFinite(bal) || bal <= 0) {
        setError(
          `Loan row ${i + 1} needs a valid lender name and positive balance in R.`
        );
        return;
      }
      validLoans.push({
        id: `loan-${Date.now()}-${i + 1}`,
        lender: row.lender.trim(),
        initialBalance: bal,
        apr: Number.isFinite(apr) ? Math.max(0, apr) : 0,
        directPayments: 0,
        priority: Number.isFinite(pri) && pri > 0 ? pri : i + 1,
      });
    }

    const nowIso = new Date().toISOString();
    const quitIso = parsedQuit.toISOString();

    const cleanLedger: StateLedger = {
      version: '1.0.0',
      operatorId: operatorId.trim() || 'WFH-OPERATOR-01',
      quitTimestamp: quitIso,
      weeklyVapeSpend: weekly,
      unitRelapseCost: unit,
      loans: validLoans,
      manualPayments: [],
      relapses: [],
      loggedTriggers: [],
      habits: createStarterHabits(new Date(), false),
      urgesDefeated: 0,
      currentStreakStart: quitIso,
      lastUpdated: nowIso,
    };

    onInitialize(cleanLedger);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wizard-title"
    >
      <div className="w-full max-w-2xl bg-[#111827] border border-slate-700/80 rounded-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2
              id="wizard-title"
              className="font-display text-lg font-semibold text-slate-50"
            >
              Initialize My Real Baseline
            </h2>
            <p className="text-xs text-slate-400">
              Set your exact quit timestamp, weekly vape spend, unit cost, and real loans.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close baseline wizard"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Step 1: Quit Timestamp & Operator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="wiz-quit"
                  className="text-xs font-medium text-slate-300"
                >
                  Quit Timestamp
                </label>
                <button
                  type="button"
                  onClick={handleSetRightNow}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  Set to Right Now
                </button>
              </div>
              <input
                id="wiz-quit"
                type="datetime-local"
                value={quitLocal}
                onChange={(e) => setQuitLocal(e.target.value)}
                required
                className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="wiz-operator"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Operator Callsign
              </label>
              <input
                id="wiz-operator"
                type="text"
                value={operatorId}
                onChange={(e) => setOperatorId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Step 2: Spend Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
            <div>
              <label
                htmlFor="wiz-weekly"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Weekly Vape Spend (R)
              </label>
              <input
                id="wiz-weekly"
                type="number"
                min="1"
                step="0.01"
                required
                value={weeklySpend}
                onChange={(e) => setWeeklySpend(e.target.value)}
                placeholder="700.00"
                className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                Daily burn rate: {formatRand(dailyPreview)} / day
              </div>
            </div>

            <div>
              <label
                htmlFor="wiz-unit"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Avg Cost per Vape / Juice Bottle (R)
              </label>
              <input
                id="wiz-unit"
                type="number"
                min="1"
                step="0.01"
                required
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="280.00"
                className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <div className="mt-1 text-xs text-slate-400">
                Used for Vape Units Avoided &amp; Cost of Caving
              </div>
            </div>
          </div>

          {/* Step 3: Multiple Loans */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Vape-Related Loans &amp; Credit Facilities
                </h3>
                <p className="text-xs text-slate-400">
                  Priority 1 is neutralized first via Debt Avalanche.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleWipeBlank}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear Fields
                </button>
                <button
                  type="button"
                  onClick={handleAddLoanRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Loan
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {loans.map((loan, idx) => (
                <div
                  key={loan.id}
                  className="grid grid-cols-12 gap-2.5 items-end bg-[#0B0F17] border border-slate-800 rounded-lg p-3"
                >
                  <div className="col-span-12 sm:col-span-5">
                    <label className="block text-xs text-slate-400 mb-1">
                      Lender {idx + 1}
                    </label>
                    <input
                      type="text"
                      value={loan.lender}
                      onChange={(e) =>
                        handleUpdateLoanRow(loan.id, 'lender', e.target.value)
                      }
                      placeholder="e.g. Capitec Credit"
                      className="w-full px-3 py-1.5 text-sm bg-[#111827] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <label className="block text-xs text-slate-400 mb-1">
                      Balance (R)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={loan.balance}
                      onChange={(e) =>
                        handleUpdateLoanRow(loan.id, 'balance', e.target.value)
                      }
                      placeholder="2500"
                      className="w-full px-2.5 py-1.5 text-sm font-mono bg-[#111827] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">
                      Rate %
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={loan.apr}
                      onChange={(e) =>
                        handleUpdateLoanRow(loan.id, 'apr', e.target.value)
                      }
                      placeholder="21.5"
                      className="w-full px-2.5 py-1.5 text-sm font-mono bg-[#111827] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs text-slate-400 mb-1">
                      Pri
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={loan.priority}
                      onChange={(e) =>
                        handleUpdateLoanRow(loan.id, 'priority', e.target.value)
                      }
                      className="w-full px-2 py-1.5 text-sm font-mono bg-[#111827] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveLoanRow(loan.id)}
                      aria-label={`Remove loan row ${idx + 1}`}
                      className="p-2 text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="text-xs text-red-400 bg-red-950/30 border border-red-900/50 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
            >
              Save Baseline &amp; Start Clock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
