import { useEffect, useState } from 'react';
import { Check, Copy, Download, Upload, X } from 'lucide-react';
import { StateLedger } from '../types/override';

interface LedgerBackupModalProps {
  open: boolean;
  onClose: () => void;
  ledger: StateLedger;
  onImportLedger: (imported: StateLedger) => void;
}

export function LedgerBackupModal({
  open,
  onClose,
  ledger,
  onImportLedger,
}: LedgerBackupModalProps) {
  const [jsonText, setJsonText] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importedOk, setImportedOk] = useState(false);

  useEffect(() => {
    if (open) {
      setJsonText(JSON.stringify(ledger, null, 2));
      setError(null);
      setImportedOk(false);
    }
  }, [open, ledger]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `<STATE_LEDGER>\n${JSON.stringify(ledger, null, 2)}\n</STATE_LEDGER>`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in sandbox; manual copy remains available
    }
  };

  const handleDownload = () => {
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

  const handleImport = () => {
    setError(null);
    setImportedOk(false);
    try {
      const cleaned = jsonText.replace(/<\/?STATE_LEDGER>/gi, '').trim();
      const parsed = JSON.parse(cleaned) as StateLedger;
      if (
        !parsed ||
        typeof parsed.quitTimestamp !== 'string' ||
        !Array.isArray(parsed.loans)
      ) {
        setError(
          'JSON must include a valid quitTimestamp string and loans array.'
        );
        return;
      }
      onImportLedger(parsed);
      setImportedOk(true);
      window.setTimeout(() => {
        setImportedOk(false);
        onClose();
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON format.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#111827] border border-slate-700/80 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2
              id="backup-modal-title"
              className="font-display text-lg font-semibold text-slate-50"
            >
              Export / Import &lt;STATE_LEDGER&gt; JSON
            </h2>
            <p className="text-xs text-slate-400">
              Instant local backup or restore across browsers and sessions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup modal"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied to Clipboard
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
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download .json
            </button>
          </div>

          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            rows={13}
            aria-label="Editable State Ledger JSON"
            className="w-full p-4 text-xs font-mono bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-blue-500 leading-relaxed"
          />

          {error && <p className="text-xs text-red-400">{error}</p>}
          {importedOk && (
            <p className="text-xs text-emerald-400">
              State ledger restored and persisted.
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#0E1420] border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleImport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Restore Pasted JSON
          </button>
        </div>
      </div>
    </div>
  );
}
