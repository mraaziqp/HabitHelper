import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Send, Trash2 } from 'lucide-react';
import { CommandLogEntry } from '../types/override';
import { formatRand } from '../engine/calculations';

interface TerminalViewProps {
  logs: CommandLogEntry[];
  onExecuteCommand: (raw: string) => void;
  onClearLogs: () => void;
}

const QUICK_COMMANDS = [
  { label: '/status', command: '/status' },
  { label: '/bored', command: '/bored' },
  { label: '/habit Sunlight', command: '/habit Sunlight' },
  { label: '/pay 300', command: '/pay 300' },
  { label: '/trigger waiting on build', command: '/trigger waiting on build' },
  { label: '/relapse 280', command: '/relapse 280' },
  { label: '/help', command: '/help' },
];

export function TerminalView({
  logs,
  onExecuteCommand,
  onClearLogs,
}: TerminalViewProps) {
  const [input, setInput] = useState('/status');
  const [expandedLedgers, setExpandedLedgers] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onExecuteCommand(input.trim());
    setInput('');
  };

  const toggleLedger = (id: string) => {
    setExpandedLedgers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyLedger = async (entry: CommandLogEntry) => {
    const formatted = `<STATE_LEDGER>\n${JSON.stringify(
      entry.ledgerSnapshot,
      null,
      2
    )}\n</STATE_LEDGER>`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in restricted iframe; keep expanded view usable
      setExpandedLedgers((prev) => ({ ...prev, [entry.id]: true }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Command Input Bar */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              Slash Command Router
            </h2>
            <p className="text-xs text-slate-400">
              Execute /status, /bored, /urge, /pay, /trigger, or /relapse with instant state ledger updates.
            </p>
          </div>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear History
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[240px] flex items-center bg-[#0B0F17] border border-slate-700 rounded-lg px-3.5 focus-within:border-blue-500">
            <span className="font-mono text-sm text-blue-400 mr-2 select-none">
              &gt;
            </span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter command (e.g. /status, /pay 500 Capitec, /bored)..."
              aria-label="Command terminal input"
              className="w-full py-2.5 text-sm font-mono bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Run Command
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Presets:</span>
          {QUICK_COMMANDS.map((preset) => (
            <button
              key={preset.command}
              type="button"
              onClick={() => setInput(preset.command)}
              className="px-2.5 py-1 text-xs font-mono text-slate-300 bg-slate-800/80 hover:bg-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* Structured Command Outputs */}
      {logs.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-300">
            No command transcripts logged yet. Run <span className="font-mono text-blue-400">/status</span> to generate your first Command Dashboard and <span className="font-mono text-slate-200">&lt;STATE_LEDGER&gt;</span> snapshot.
          </p>
          <button
            type="button"
            onClick={() => onExecuteCommand('/status')}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors cursor-pointer"
          >
            Run Initial Status Check
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {logs.map((entry) => {
            const isExpanded = Boolean(expandedLedgers[entry.id]);
            const m = entry.metricsSnapshot;
            const timeLabel = new Date(entry.timestamp).toLocaleTimeString('en-ZA', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });

            return (
              <article
                key={entry.id}
                className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 bg-[#0E1420]">
                  <div className="space-y-0.5">
                    <div className="font-mono text-xs text-blue-400">
                      {entry.rawCommand}
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-50">
                      {entry.headline}
                    </h3>
                  </div>
                  <div className="text-xs font-mono text-slate-400 tabular-nums">
                    {timeLabel} · {entry.commandType}
                  </div>
                </div>

                {/* 1. Command Dashboard Table */}
                <div className="overflow-x-auto border-b border-slate-800">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                        <th className="py-2.5 px-6 whitespace-nowrap">Time Clean</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Cash Saved</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">Debt Remaining</th>
                        <th className="py-2.5 px-4 text-right whitespace-nowrap">% Debt Wiped Out</th>
                        <th className="py-2.5 px-6 text-right whitespace-nowrap">Days Until R0 Debt</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="text-sm font-mono tabular-nums text-slate-100">
                        <td className="py-3 px-6 whitespace-nowrap">{m.formattedTimeClean}</td>
                        <td className="py-3 px-4 text-right text-emerald-400 whitespace-nowrap">
                          {formatRand(m.grossVapeCashSaved)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {formatRand(m.remainingVapeDebt)}
                        </td>
                        <td className="py-3 px-4 text-right text-blue-400 whitespace-nowrap">
                          {m.recoveryProgressPct.toFixed(2)}%
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          {m.projectedDebtFreeDays.toFixed(2)} days
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* 2. Debt Waterfall & 3. Tactical Brief */}
                <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 border-b border-slate-800">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 mb-2.5">
                      Debt Waterfall Status
                    </h4>
                    <ul className="space-y-2 text-xs text-slate-200 leading-relaxed font-mono">
                      {entry.waterfallBullets.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-400 mb-2.5">
                      Neurological &amp; WFH Tactical Brief
                    </h4>
                    <ul className="space-y-2 text-sm text-slate-200 leading-relaxed">
                      {entry.tacticalBrief.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 4. STATE_LEDGER Block */}
                <div className="px-6 py-3 bg-[#0B0F17]">
                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => toggleLedger(entry.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                      &lt;STATE_LEDGER&gt; JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyLedger(entry)}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 cursor-pointer whitespace-nowrap"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Ledger</span>
                        </>
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <pre className="mt-3 p-4 rounded-lg bg-[#111827] border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto leading-relaxed">
                      {`<STATE_LEDGER>\n${JSON.stringify(
                        entry.ledgerSnapshot,
                        null,
                        2
                      )}\n</STATE_LEDGER>`}
                    </pre>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
