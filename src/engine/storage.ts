import { createEmptyStateLedger } from '../data/defaultState';
import { createStarterHabits } from '../engine/habits';
import { StateLedger } from '../types/override';

const LEDGER_STORAGE_KEY = 'override01_state_ledger_v1';
const LOGS_STORAGE_KEY = 'override01_command_logs_v1';

export function isLedgerInitialized(ledger: StateLedger): boolean {
  return (
    ledger.weeklyVapeSpend > 0 ||
    ledger.unitRelapseCost > 0 ||
    ledger.loans.length > 0 ||
    ledger.manualPayments.length > 0 ||
    ledger.relapses.length > 0
  );
}

export function normalizeLedger(
  parsed: Partial<StateLedger>,
  now: Date = new Date()
): StateLedger {
  const fallback = createEmptyStateLedger(now);
  return {
    version: parsed.version || fallback.version,
    operatorId: parsed.operatorId || fallback.operatorId,
    quitTimestamp: parsed.quitTimestamp || fallback.quitTimestamp,
    weeklyVapeSpend: Number(parsed.weeklyVapeSpend) || 0,
    unitRelapseCost: Number(parsed.unitRelapseCost) || 0,
    loans: Array.isArray(parsed.loans) ? parsed.loans : [],
    manualPayments: Array.isArray(parsed.manualPayments) ? parsed.manualPayments : [],
    relapses: Array.isArray(parsed.relapses) ? parsed.relapses : [],
    loggedTriggers: Array.isArray(parsed.loggedTriggers) ? parsed.loggedTriggers : [],
    habits: Array.isArray(parsed.habits)
      ? parsed.habits
      : createStarterHabits(now, false),
    urgesDefeated: Number(parsed.urgesDefeated) || 0,
    currentStreakStart:
      parsed.currentStreakStart || parsed.quitTimestamp || fallback.quitTimestamp,
    lastUpdated: parsed.lastUpdated || now.toISOString(),
  };
}

export function hasLocalSavedLedger(): boolean {
  try {
    const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<StateLedger>;
    if (!parsed || typeof parsed.quitTimestamp !== 'string') return false;
    return isLedgerInitialized(normalizeLedger(parsed));
  } catch {
    return false;
  }
}

export function loadStateLedger(): StateLedger {
  try {
    const raw = localStorage.getItem(LEDGER_STORAGE_KEY);
    if (!raw) {
      return createEmptyStateLedger();
    }
    const parsed = JSON.parse(raw) as Partial<StateLedger>;
    if (
      !parsed ||
      typeof parsed.quitTimestamp !== 'string' ||
      !Array.isArray(parsed.loans)
    ) {
      return createEmptyStateLedger();
    }
    return normalizeLedger(parsed);
  } catch {
    return createEmptyStateLedger();
  }
}

export function saveStateLedger(ledger: StateLedger): void {
  try {
    localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(ledger));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadCommandLogs<T>(): T[] {
  try {
    const raw = localStorage.getItem(LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCommandLogs<T>(logs: T[]): void {
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 40)));
  } catch {
    // Ignore storage quota issues gracefully
  }
}
