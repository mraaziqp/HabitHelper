import {
  Activity,
  FileJson,
  Flame,
  Landmark,
  SlidersHorizontal,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import { AppView, ComputedMetrics } from '../types/override';
import { formatRand } from '../engine/calculations';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenBackup: () => void;
  metrics: ComputedMetrics;
  urgesDefeated: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Command Overview', icon: Activity },
  { id: 'habits', label: 'Habit & Dopamine', icon: Zap },
  { id: 'terminal', label: 'Command Terminal', icon: Terminal },
  { id: 'debt', label: 'Debt Avalanche', icon: Landmark },
  { id: 'triggers', label: 'WFH Triggers', icon: Flame },
  { id: 'baseline', label: 'Baseline & Ledger', icon: SlidersHorizontal },
];

export function Sidebar({
  activeView,
  onSelectView,
  onOpenBackup,
  metrics,
  urgesDefeated,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col justify-between bg-[#0E131D] border-r border-slate-800/90 px-4 py-6">
      <div>
        <div className="px-2 pb-6 border-b border-slate-800/80">
          <div className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap">
            OVERRIDE-01
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Recovery &amp; Debt Elimination
          </div>
        </div>

        <nav className="mt-5 space-y-1" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-800/90 text-slate-50'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-blue-400' : 'text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-5 border-t border-slate-800/80 px-2 space-y-3">
        <div>
          <div className="text-xs text-slate-400">Daily Burn Redirected</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
            {formatRand(metrics.dailyBurnRate)} / day
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Urges Defeated</span>
          <span className="font-mono font-medium text-slate-200 tabular-nums">
            {urgesDefeated}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Debt Cleared</span>
          <span className="font-mono font-medium text-slate-200 tabular-nums">
            {metrics.recoveryProgressPct.toFixed(2)}%
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenBackup();
            onCloseMobile();
          }}
          className="w-full mt-2 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileJson className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          Export / Import Ledger
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[264px] max-w-[82vw] h-full">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="absolute top-4 right-3 p-2 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {content}
          </div>
        </div>
      )}
    </>
  );
}
