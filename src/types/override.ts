export interface VapeLoan {
  id: string;
  lender: string;
  initialBalance: number;
  apr: number;
  directPayments: number;
  priority?: number;
  priorityNote?: string;
}

export interface PaymentEntry {
  id: string;
  timestamp: string;
  lender: string;
  loanId: string;
  amount: number;
  note?: string;
}

export interface TriggerEntry {
  id: string;
  timestamp: string;
  description: string;
  assignedReplacement: string;
  category: 'boredom' | 'transition' | 'stress' | 'habitual';
  counteredCount: number;
}

export interface RelapseEntry {
  id: string;
  timestamp: string;
  amountSpent: number;
  hoursBeforeReset: number;
  daysAdded: number;
  rootCausePatches: string[];
}

export type HabitAnchor =
  | 'Morning Boot-Up'
  | 'Midday Lunch Break'
  | 'Afternoon Boredom Slump'
  | 'End of Workday';

export type HabitCompletionTier = 'floor' | 'full';

export interface DopamineHabit {
  id: string;
  title: string;
  anchor: HabitAnchor;
  floorDescription: string;
  fullDescription: string;
  completions: Record<string, HabitCompletionTier>; // YYYY-MM-DD -> 'floor' | 'full'
  createdAt: string;
}

export interface StateLedger {
  version: string;
  operatorId: string;
  quitTimestamp: string; // ISO 8601
  weeklyVapeSpend: number; // ZAR
  unitRelapseCost: number; // ZAR cost of 1 disposable or juice bottle
  loans: VapeLoan[];
  manualPayments: PaymentEntry[];
  relapses: RelapseEntry[];
  loggedTriggers: TriggerEntry[];
  habits: DopamineHabit[];
  urgesDefeated: number;
  currentStreakStart: string;
  lastUpdated: string;
}

export interface LoanWaterfallStatus {
  id: string;
  lender: string;
  apr: number;
  priority: number;
  initialBalance: number;
  directPayments: number;
  avalancheCashApplied: number;
  totalNeutralized: number;
  remainingBalance: number;
  pctNeutralized: number;
  annualInterestSaved: number;
  status: 'NEUTRALIZED' | 'ACTIVE_TARGET' | 'QUEUED';
}

export interface ComputedMetrics {
  referenceTime: string;
  elapsedMs: number;
  hoursClean: number;
  daysClean: number;
  formattedTimeClean: string;
  dailyBurnRate: number;
  hourlyBurnRate: number;
  grossVapeCashSaved: number;
  vapeUnitsAvoided: number;
  manualExtraDebtPayments: number;
  relapseSpendTotal: number;
  netDebtRecovered: number;
  initialTotalDebt: number;
  effectiveTotalDebt: number;
  remainingVapeDebt: number;
  recoveryProgressPct: number;
  projectedDebtFreeDays: number;
  projectedDebtFreeDate: string;
  annualInterestSaved: number;
  accruedInterestSaved: number;
  waterfall: LoanWaterfallStatus[];
  costOfCavingRands: number;
  costOfCavingDays: number;
}

export interface NeuralStage {
  id: string;
  minHours: number;
  maxHours: number | null;
  title: string;
  receptorState: string;
  dopamineStatus: string;
  wfhRiskProfile: string;
  deskAction: string;
}

export interface PatternInterrupt {
  id: string;
  title: string;
  durationSeconds: number;
  protocol: string;
  mechanism: string;
  deskSetup: string;
}

export interface CommandLogEntry {
  id: string;
  timestamp: string;
  rawCommand: string;
  commandType:
    | 'status'
    | 'bored'
    | 'pay'
    | 'trigger'
    | 'relapse'
    | 'habit'
    | 'help'
    | 'error';
  headline: string;
  metricsSnapshot: ComputedMetrics;
  waterfallBullets: string[];
  tacticalBrief: string[];
  interruptDeployed?: PatternInterrupt;
  ledgerSnapshot: StateLedger;
}

export type AppView =
  | 'overview'
  | 'habits'
  | 'terminal'
  | 'debt'
  | 'triggers'
  | 'baseline';
