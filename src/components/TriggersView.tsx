import { useState } from 'react';
import { Check, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { StateLedger } from '../types/override';
import { PATTERN_INTERRUPTS } from '../engine/protocols';

interface TriggersViewProps {
  ledger: StateLedger;
  onAddTrigger: (description: string) => void;
  onCounterTrigger: (triggerId: string) => void;
  onDeleteTrigger: (triggerId: string) => void;
  onOpenInterrupt: () => void;
}

export function TriggersView({
  ledger,
  onAddTrigger,
  onCounterTrigger,
  onDeleteTrigger,
  onOpenInterrupt,
}: TriggersViewProps) {
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    onAddTrigger(description.trim());
    setDescription('');
  };

  return (
    <div className="space-y-8">
      {/* Add Trigger Bar */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              WFH Trigger Replacement Matrix
            </h2>
            <p className="text-xs text-slate-400">
              Map laptop micro-boredom moments and transitions to permanent physical desk countermeasures.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenInterrupt}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            Start 60s Reset Now
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe WFH trigger (e.g. 'After morning standup', 'Waiting for Docker build')..."
            aria-label="New WFH trigger description"
            className="flex-1 min-w-[240px] px-3.5 py-2.5 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Map Trigger
          </button>
        </form>
      </section>

      {/* Mapped Triggers */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-50">
            Active Desk Trigger Countermeasures
          </h3>
        </div>

        {ledger.loggedTriggers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No triggers logged yet. Add your primary laptop boredom cues above to assign physical replacements.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {ledger.loggedTriggers.map((trig) => (
              <div
                key={trig.id}
                className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-400">
                    {trig.category} · Logged{' '}
                    {new Date(trig.timestamp).toLocaleDateString('en-ZA')} ·{' '}
                    <span className="font-mono text-emerald-400 tabular-nums">
                      {trig.counteredCount}x countered
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-100">
                    Cue: {trig.description}
                  </div>
                  <div className="text-sm text-slate-300 leading-relaxed">
                    Replacement: {trig.assignedReplacement}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCounterTrigger(trig.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-300 bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-800/60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Countered
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTrigger(trig.id)}
                    aria-label={`Delete trigger ${trig.description}`}
                    className="p-2 text-slate-500 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pattern Interrupt Reference Library */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-50">
            60-Second Laptop Pattern Interrupt Library
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-slate-800/70">
          {PATTERN_INTERRUPTS.map((item) => (
            <div key={item.id} className="bg-[#111827] p-6 space-y-2">
              <div className="text-xs text-blue-400 font-medium">
                {item.durationSeconds}s Protocol · {item.deskSetup}
              </div>
              <h4 className="font-display text-sm font-semibold text-slate-100">
                {item.title}
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {item.protocol}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Why it works: {item.mechanism}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
