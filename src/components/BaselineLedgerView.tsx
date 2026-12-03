import { useEffect, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Upload } from 'lucide-react';
import { StateLedger } from '../types/override';
import { round2 } from '../engine/calculations';

interface BaselineLedgerViewProps {
  ledger: StateLedger;
  onUpdateBaseline: (updates: {
    operatorId: string;
    quitTimestamp: string;
    weeklyVapeSpend: number;
    unitRelapseCost: number;
  }) => void;
  onImportLedger: (imported: StateLedger) => void;
  onResetToDefault: () => void;
  onOpenWizard: () => void;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function BaselineLedgerView({
  ledger,
  onUpdateBaseline,
  onImportLedger,
  onResetToDefault,
  onOpenWizard,
}: BaselineLedgerViewProps) {
  const [operatorId, setOperatorId] = useState(ledger.operatorId);
  const [quitLocal, setQuitLocal] = useState(
    toDatetimeLocalValue(ledger.quitTimestamp)
  );
  const [weeklySpend, setWeeklySpend] = useState(String(ledger.weeklyVapeSpend));
  const [unitCost, setUnitCost] = useState(String(ledger.unitRelapseCost));
  const [savedNotice, setSavedNotice] = useState(false);

  const [ledgerJsonText, setLedgerJsonText] = useState(
    JSON.stringify(ledger, null, 2)
  );
  const [importError, setImportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOperatorId(ledger.operatorId);
    setQuitLocal(toDatetimeLocalValue(ledger.quitTimestamp));
    setWeeklySpend(String(ledger.weeklyVapeSpend));
    setUnitCost(String(ledger.unitRelapseCost));
    setLedgerJsonText(JSON.stringify(ledger, null, 2));
  }, [ledger]);

  const handleSaveBaseline = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDate = new Date(quitLocal);
    if (Number.isNaN(parsedDate.getTime())) return;
    const weekly = round2(parseFloat(weeklySpend));
    const unit = round2(parseFloat(unitCost));
    onUpdateBaseline({
      operatorId: operatorId.trim() || 'WFH-OPERATOR-01',
      quitTimestamp: parsedDate.toISOString(),
      weeklyVapeSpend: Number.isFinite(weekly) ? Math.max(0, weekly) : 0,
      unitRelapseCost: Number.isFinite(unit) ? Math.max(0, unit) : 0,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleSetQuitNow = () => {
    const nowIso = new Date().toISOString();
    setQuitLocal(toDatetimeLocalValue(nowIso));
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(
        `<STATE_LEDGER>\n${JSON.stringify(ledger, null, 2)}\n</STATE_LEDGER>`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(ledger, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `override-01-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyJson = () => {
    setImportError(null);
    try {
      const cleaned = ledgerJsonText
        .replace(/<\/?STATE_LEDGER>/gi, '')
        .trim();
      const parsed = JSON.parse(cleaned) as StateLedger;
      if (
        !parsed ||
        typeof parsed.quitTimestamp !== 'string' ||
        !Array.isArray(parsed.loans)
      ) {
        setImportError(
          'JSON must include valid quitTimestamp string and loans array.'
        );
        return;
      }
      onImportLedger(parsed);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Invalid JSON payload'
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Baseline Configuration */}
      <form
        onSubmit={handleSaveBaseline}
        className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              Baseline Parameters
            </h2>
            <p className="text-xs text-slate-400">
              Calibrate your quit timestamp and South African Rand weekly vape spend.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenWizard}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Initialize My Real Baseline
            </button>
            <button
              type="button"
              onClick={onResetToDefault}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Ledger to Zero
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="baseline-operator"
              className="block text-xs text-slate-400 mb-1.5"
            >
              Operator Identifier
            </label>
            <input
              id="baseline-operator"
              type="text"
              value={operatorId}
              onChange={(e) => setOperatorId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="baseline-quit"
                className="block text-xs text-slate-400"
              >
                Quit Timestamp
              </label>
              <button
                type="button"
                onClick={handleSetQuitNow}
                className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Set to Now
              </button>
            </div>
            <input
              id="baseline-quit"
              type="datetime-local"
              value={quitLocal}
              onChange={(e) => setQuitLocal(e.target.value)}
              required
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="baseline-weekly"
              className="block text-xs text-slate-400 mb-1.5"
            >
              Weekly Vape Spend (ZAR)
            </label>
            <input
              id="baseline-weekly"
              type="number"
              min="0"
              step="0.01"
              value={weeklySpend}
              onChange={(e) => setWeeklySpend(e.target.value)}
              required
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="baseline-unit"
              className="block text-xs text-slate-400 mb-1.5"
            >
              Single Disposable / Juice Cost (ZAR)
            </label>
            <input
              id="baseline-unit"
              type="number"
              min="0"
              step="0.01"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              required
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
          >
            Save Baseline
          </button>
          {savedNotice && (
            <span className="text-xs text-emerald-400">
              Baseline updated and persisted.
            </span>
          )}
        </div>
      </form>

      {/* STATE_LEDGER JSON Inspector & Importer */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              &lt;STATE_LEDGER&gt; JSON Continuity
            </h2>
            <p className="text-xs text-slate-400">
              Copy, export, or paste a saved &lt;STATE_LEDGER&gt; JSON block for exact session continuity.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Ledger JSON
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export File
            </button>
          </div>
        </div>

        <textarea
          value={ledgerJsonText}
          onChange={(e) => setLedgerJsonText(e.target.value)}
          rows={14}
          aria-label="State Ledger JSON payload"
          className="w-full p-4 text-xs font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500 leading-relaxed"
        />

        {importError && (
          <p className="text-xs text-red-400">{importError}</p>
        )}

        <button
          type="button"
          onClick={handleApplyJson}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Apply Pasted Ledger
        </button>
      </section>
    </div>
  );
}
