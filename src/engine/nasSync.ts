import { StateLedger } from '../types/override';
import { isLedgerInitialized, normalizeLedger } from './storage';

const NAS_API_URL =
  import.meta.env.VITE_NAS_API_URL || 'http://localhost:3001/api/ledger';

export interface NasFetchResult {
  online: boolean;
  initialized: boolean;
  ledger: StateLedger | null;
  savedAt: string | null;
  storagePath?: string;
}

export interface NasSaveResult {
  ok: boolean;
  savedAt: string | null;
  backupFile?: string;
  error?: string;
}

export async function fetchLedgerFromNas(
  timeoutMs: number = 2500
): Promise<NasFetchResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(NAS_API_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return { online: false, initialized: false, ledger: null, savedAt: null };
    }
    const data = await res.json();
    if (data && data.initialized && data.ledger) {
      const normalized = normalizeLedger(data.ledger);
      return {
        online: true,
        initialized: isLedgerInitialized(normalized),
        ledger: normalized,
        savedAt: typeof data.savedAt === 'string' ? data.savedAt : null,
        storagePath: data.storagePath,
      };
    }
    return {
      online: true,
      initialized: false,
      ledger: null,
      savedAt: typeof data.savedAt === 'string' ? data.savedAt : null,
      storagePath: data.storagePath,
    };
  } catch {
    return { online: false, initialized: false, ledger: null, savedAt: null };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function postLedgerToNas(
  ledger: StateLedger,
  timeoutMs: number = 3500
): Promise<NasSaveResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(NAS_API_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ledger),
    });
    if (!res.ok) {
      return { ok: false, savedAt: null, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      savedAt: typeof data?.savedAt === 'string' ? data.savedAt : new Date().toISOString(),
      backupFile: data?.backupFile,
    };
  } catch (err) {
    return {
      ok: false,
      savedAt: null,
      error: err instanceof Error ? err.message : 'NAS unreachable',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
