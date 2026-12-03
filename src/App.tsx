import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HardDrive, Menu, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import {
  AppView,
  CommandLogEntry,
  HabitAnchor,
  HabitCompletionTier,
  PatternInterrupt,
  StateLedger,
  VapeLoan,
} from './types/override';
import { createEmptyStateLedger } from './data/defaultState';
import { computeMetrics } from './engine/calculations';
import { executeCommand } from './engine/commandRouter';
import { getLocalDateKey } from './engine/habits';
import { fetchLedgerFromNas, postLedgerToNas } from './engine/nasSync';
import {
  hasLocalSavedLedger,
  isLedgerInitialized,
  loadCommandLogs,
  loadStateLedger,
  saveCommandLogs,
  saveStateLedger,
} from './engine/storage';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { HabitsView } from './components/HabitsView';
import { TerminalView } from './components/TerminalView';
import { DebtAvalancheView } from './components/DebtAvalancheView';
import { TriggersView } from './components/TriggersView';
import { BaselineLedgerView } from './components/BaselineLedgerView';
import { EmergencyOverrideModal } from './components/EmergencyOverrideModal';
import { BaselineWizardModal } from './components/BaselineWizardModal';
import { LedgerBackupModal } from './components/LedgerBackupModal';

const VIEW_LABELS: Record<AppView, string> = {
  overview: 'Command Overview',
  habits: 'Habit & Dopamine Rebuilder',
  terminal: 'Command Terminal',
  debt: 'Debt Avalanche',
  triggers: 'WFH Triggers',
  baseline: 'Baseline & Ledger',
};

export default function App() {
  const [ledger, setLedger] = useState<StateLedger>(() => loadStateLedger());
  const [commandLogs, setCommandLogs] = useState<CommandLogEntry[]>(() =>
    loadCommandLogs<CommandLogEntry>()
  );
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [now, setNow] = useState<Date>(() => new Date());
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [nasSynced, setNasSynced] = useState(false);
  const [lastNasWriteAt, setLastNasWriteAt] = useState<string | null>(null);
  const bootCompleteRef = useRef(false);
  const syncTimerRef = useRef<number | null>(null);
  const lastHourMilestoneRef = useRef<number | null>(null);

  // Live 1-second clock tick for exact temporal and cash-saved precision
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Boot sequence: try NAS first (GET http://localhost:3001/api/ledger), fallback to localStorage
  useEffect(() => {
    let active = true;

    async function bootstrapLedger() {
      const nasResult = await fetchLedgerFromNas();
      if (!active) return;

      if (nasResult.online && nasResult.initialized && nasResult.ledger) {
        setLedger(nasResult.ledger);
        saveStateLedger(nasResult.ledger);
        setNasSynced(true);
        setLastNasWriteAt(nasResult.savedAt || new Date().toISOString());
        bootCompleteRef.current = true;
        return;
      }

      const localHasData = hasLocalSavedLedger();
      const localLedger = loadStateLedger();

      if (localHasData && isLedgerInitialized(localLedger)) {
        setLedger(localLedger);
        if (nasResult.online) {
          const pushed = await postLedgerToNas(localLedger);
          if (!active) return;
          if (pushed.ok) {
            setNasSynced(true);
            setLastNasWriteAt(pushed.savedAt);
          } else {
            setNasSynced(false);
          }
        } else {
          setNasSynced(false);
        }
        bootCompleteRef.current = true;
        return;
      }

      // Fresh production boot with zero saved data -> zero slate + open onboarding wizard
      const emptyLedger = createEmptyStateLedger(new Date());
      setLedger(emptyLedger);
      saveStateLedger(emptyLedger);
      setNasSynced(nasResult.online);
      if (nasResult.online && nasResult.savedAt) {
        setLastNasWriteAt(nasResult.savedAt);
      }
      setWizardOpen(true);
      bootCompleteRef.current = true;
    }

    bootstrapLedger();

    return () => {
      active = false;
    };
  }, []);

  // Synchronous + reactive localStorage persistence
  const commitLedger = useCallback(
    (updater: StateLedger | ((prev: StateLedger) => StateLedger)) => {
      setLedger((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        saveStateLedger(next);
        return next;
      });
    },
    []
  );

  const commitLogs = useCallback(
    (
      updater:
        | CommandLogEntry[]
        | ((prev: CommandLogEntry[]) => CommandLogEntry[])
    ) => {
      setCommandLogs((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        saveCommandLogs(next);
        return next;
      });
    },
    []
  );

  useEffect(() => {
    saveStateLedger(ledger);
  }, [ledger]);

  useEffect(() => {
    saveCommandLogs(commandLogs);
  }, [commandLogs]);

  // Debounced auto-sync POST to NAS whenever initialized ledger updates
  useEffect(() => {
    if (!bootCompleteRef.current) return;
    if (!isLedgerInitialized(ledger)) return;

    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }

    syncTimerRef.current = window.setTimeout(async () => {
      const result = await postLedgerToNas(ledger);
      if (result.ok) {
        setNasSynced(true);
        setLastNasWriteAt(result.savedAt || new Date().toISOString());
      } else {
        setNasSynced(false);
      }
    }, 700);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [ledger]);

  const metrics = useMemo(() => computeMetrics(ledger, now), [ledger, now]);

  // Also sync to NAS on hourly clean-time milestones when initialized
  useEffect(() => {
    if (!bootCompleteRef.current || !isLedgerInitialized(ledger)) return;
    const currentWholeHour = Math.floor(metrics.hoursClean);
    if (lastHourMilestoneRef.current === null) {
      lastHourMilestoneRef.current = currentWholeHour;
      return;
    }
    if (currentWholeHour > lastHourMilestoneRef.current) {
      lastHourMilestoneRef.current = currentWholeHour;
      postLedgerToNas({
        ...ledger,
        lastUpdated: new Date().toISOString(),
      }).then((result) => {
        if (result.ok) {
          setNasSynced(true);
          setLastNasWriteAt(result.savedAt || new Date().toISOString());
        } else {
          setNasSynced(false);
        }
      });
    }
  }, [metrics.hoursClean, ledger]);

  const handleRunCommand = (rawCommand: string) => {
    const { nextLedger, entry } = executeCommand(rawCommand, ledger);
    commitLedger(nextLedger);
    commitLogs((prev) => [entry, ...prev]);
  };

  const handleQuickPay = (amount: number, lender: string) => {
    handleRunCommand(`/pay ${amount} ${lender}`);
  };

  const handleQuickTrigger = (description: string) => {
    handleRunCommand(`/trigger ${description}`);
  };

  const handleQuickRelapse = (amount: number) => {
    handleRunCommand(`/relapse ${amount}`);
  };

  const handleCompleteInterrupt = (_interrupt: PatternInterrupt) => {
    handleRunCommand('/bored');
  };

  const handleSetHabitCompletion = (
    habitId: string,
    tier: HabitCompletionTier | null
  ) => {
    const todayKey = getLocalDateKey(new Date());
    commitLedger((prev) => ({
      ...prev,
      habits: (prev.habits || []).map((h) => {
        if (h.id !== habitId) return h;
        const nextCompletions = { ...h.completions };
        if (tier === null) {
          delete nextCompletions[todayKey];
        } else {
          nextCompletions[todayKey] = tier;
        }
        return { ...h, completions: nextCompletions };
      }),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleCompleteMicroHabitFromModal = (
    habitId: string,
    tier: HabitCompletionTier
  ) => {
    const todayKey = getLocalDateKey(new Date());
    commitLedger((prev) => ({
      ...prev,
      urgesDefeated: prev.urgesDefeated + 1,
      habits: (prev.habits || []).map((h) => {
        if (h.id !== habitId) return h;
        return {
          ...h,
          completions: {
            ...h.completions,
            [todayKey]: tier,
          },
        };
      }),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleAddHabit = (habit: {
    title: string;
    anchor: HabitAnchor;
    floorDescription: string;
    fullDescription: string;
  }) => {
    const id = `habit-${Date.now()}`;
    commitLedger((prev) => ({
      ...prev,
      habits: [
        ...(prev.habits || []),
        {
          id,
          ...habit,
          completions: {},
          createdAt: new Date().toISOString(),
        },
      ],
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateHabit = (
    habitId: string,
    updates: {
      title: string;
      anchor: HabitAnchor;
      floorDescription: string;
      fullDescription: string;
    }
  ) => {
    commitLedger((prev) => ({
      ...prev,
      habits: (prev.habits || []).map((h) =>
        h.id === habitId ? { ...h, ...updates } : h
      ),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleDeleteHabit = (habitId: string) => {
    commitLedger((prev) => ({
      ...prev,
      habits: (prev.habits || []).filter((h) => h.id !== habitId),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleAddLoan = (loan: Omit<VapeLoan, 'id'>) => {
    const id = `loan-${Date.now()}`;
    commitLedger((prev) => ({
      ...prev,
      loans: [
        ...prev.loans,
        { ...loan, id, priority: prev.loans.length + 1 },
      ],
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleRemoveLoan = (loanId: string) => {
    commitLedger((prev) => ({
      ...prev,
      loans: prev.loans.filter((l) => l.id !== loanId),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleCounterTrigger = (triggerId: string) => {
    commitLedger((prev) => ({
      ...prev,
      urgesDefeated: prev.urgesDefeated + 1,
      loggedTriggers: prev.loggedTriggers.map((t) =>
        t.id === triggerId ? { ...t, counteredCount: t.counteredCount + 1 } : t
      ),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleDeleteTrigger = (triggerId: string) => {
    commitLedger((prev) => ({
      ...prev,
      loggedTriggers: prev.loggedTriggers.filter((t) => t.id !== triggerId),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleUpdateBaseline = (updates: {
    operatorId: string;
    quitTimestamp: string;
    weeklyVapeSpend: number;
    unitRelapseCost: number;
  }) => {
    commitLedger((prev) => ({
      ...prev,
      ...updates,
      currentStreakStart: updates.quitTimestamp,
      lastUpdated: new Date().toISOString(),
    }));
  };

  const handleInitializeRealBaseline = (newLedger: StateLedger) => {
    commitLedger(newLedger);
    const { entry } = executeCommand('/status', newLedger);
    commitLogs([entry]);
    setActiveView('overview');
  };

  const handleImportLedger = (imported: StateLedger) => {
    commitLedger(imported);
    const { entry } = executeCommand('/status', imported);
    commitLogs((prev) => [entry, ...prev]);
  };

  const handleResetToZero = () => {
    const empty = createEmptyStateLedger(new Date());
    commitLedger(empty);
    commitLogs([]);
    setWizardOpen(true);
  };

  const formattedNasTime = lastNasWriteAt
    ? new Date(lastNasWriteAt).toLocaleTimeString('en-ZA', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenBackup={() => setBackupOpen(true)}
        metrics={metrics}
        urgesDefeated={ledger.urgesDefeated}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 bg-[#0B0F17]/95 backdrop-blur border-b border-slate-800/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">
                {ledger.operatorId}
              </span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-50 truncate">
                {VIEW_LABELS[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live NAS Sync Pill */}
            <div
              title={
                nasSynced && formattedNasTime
                  ? `Last NAS disk write at ${formattedNasTime}`
                  : 'NAS sync server offline — saving to browser localStorage'
              }
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-medium rounded-full border whitespace-nowrap shrink-0 tabular-nums ${
                nasSynced
                  ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300'
                  : 'bg-amber-950/50 border-amber-700/60 text-amber-300'
              }`}
            >
              <HardDrive className="w-3 h-3 shrink-0" />
              <span>
                {nasSynced ? 'NAS SYNCED • LIVE' : 'LOCAL CACHE ONLY'}
              </span>
              {formattedNasTime && (
                <span className="opacity-80">· {formattedNasTime}</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400" />
              Initialize Baseline
            </button>
            <button
              type="button"
              onClick={() => setOverrideModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              Boredom / Urge Override
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeView === 'overview' && (
            <OverviewView
              ledger={ledger}
              metrics={metrics}
              onOpenInterrupt={() => setOverrideModalOpen(true)}
              onNavigate={setActiveView}
              onQuickPay={handleQuickPay}
              onQuickTrigger={handleQuickTrigger}
              onSetHabitCompletion={handleSetHabitCompletion}
            />
          )}

          {activeView === 'habits' && (
            <HabitsView
              habits={ledger.habits || []}
              onSetHabitCompletion={handleSetHabitCompletion}
              onAddHabit={handleAddHabit}
              onUpdateHabit={handleUpdateHabit}
              onDeleteHabit={handleDeleteHabit}
            />
          )}

          {activeView === 'terminal' && (
            <TerminalView
              logs={commandLogs}
              onExecuteCommand={handleRunCommand}
              onClearLogs={() => commitLogs([])}
            />
          )}

          {activeView === 'debt' && (
            <DebtAvalancheView
              ledger={ledger}
              metrics={metrics}
              onLogPayment={handleQuickPay}
              onAddLoan={handleAddLoan}
              onRemoveLoan={handleRemoveLoan}
            />
          )}

          {activeView === 'triggers' && (
            <TriggersView
              ledger={ledger}
              onAddTrigger={handleQuickTrigger}
              onCounterTrigger={handleCounterTrigger}
              onDeleteTrigger={handleDeleteTrigger}
              onOpenInterrupt={() => setOverrideModalOpen(true)}
            />
          )}

          {activeView === 'baseline' && (
            <BaselineLedgerView
              ledger={ledger}
              onUpdateBaseline={handleUpdateBaseline}
              onImportLedger={handleImportLedger}
              onResetToDefault={handleResetToZero}
              onOpenWizard={() => setWizardOpen(true)}
            />
          )}
        </main>
      </div>

      <EmergencyOverrideModal
        open={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        metrics={metrics}
        urgesDefeated={ledger.urgesDefeated}
        habits={ledger.habits || []}
        onCompleteDefeat={handleCompleteInterrupt}
        onCompleteMicroHabit={handleCompleteMicroHabitFromModal}
        onQuickLogRelapse={handleQuickRelapse}
      />

      <BaselineWizardModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onInitialize={handleInitializeRealBaseline}
      />

      <LedgerBackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        ledger={ledger}
        onImportLedger={handleImportLedger}
      />
    </div>
  );
}
