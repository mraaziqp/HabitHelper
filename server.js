import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = Number(process.env.NAS_SERVER_PORT) || 3001;
const STORAGE_DIR = path.resolve(
  process.env.NAS_STORAGE_PATH || path.join(process.cwd(), 'data')
);

const LEDGER_FILENAME = 'override01-ledger.json';

function resolveSafeFile(filename) {
  const resolved = path.resolve(STORAGE_DIR, filename);
  const boundary = STORAGE_DIR.endsWith(path.sep)
    ? STORAGE_DIR
    : STORAGE_DIR + path.sep;
  if (!resolved.startsWith(boundary)) {
    throw new Error('Resolved path escapes configured NAS_STORAGE_PATH');
  }
  return resolved;
}

function ensureStorageDir() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
  }
}

function atomicWriteJson(targetPath, payload) {
  ensureStorageDir();
  const dir = path.dirname(targetPath);
  const tempPath = path.join(
    dir,
    `.${path.basename(targetPath)}.tmp-${process.pid}-${Date.now()}`
  );
  const serialized = JSON.stringify(payload, null, 2);
  fs.writeFileSync(tempPath, serialized, { encoding: 'utf8' });
  fs.renameSync(tempPath, targetPath);
}

function getLocalDateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidLedgerPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  if (typeof body.quitTimestamp !== 'string') return false;
  if (!Array.isArray(body.loans)) return false;
  if (typeof body.weeklyVapeSpend !== 'number') return false;
  if (typeof body.unitRelapseCost !== 'number') return false;
  return true;
}

app.use(express.json({ limit: '2mb' }));

// CORS middleware for local Vite dev (3000), preview, and LAN access
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedLocal =
    !origin ||
    /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/i.test(
      origin
    ) ||
    (process.env.APP_URL && origin === process.env.APP_URL);

  if (origin && allowedLocal) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, storageDir: STORAGE_DIR });
});

app.get('/api/ledger', (_req, res) => {
  try {
    ensureStorageDir();
    const ledgerPath = resolveSafeFile(LEDGER_FILENAME);

    if (!fs.existsSync(ledgerPath)) {
      atomicWriteJson(ledgerPath, { initialized: false, ledger: null });
      return res.json({
        initialized: false,
        ledger: null,
        savedAt: null,
        storagePath: ledgerPath,
      });
    }

    const raw = fs.readFileSync(ledgerPath, 'utf8').trim();
    if (!raw) {
      return res.json({
        initialized: false,
        ledger: null,
        savedAt: null,
        storagePath: ledgerPath,
      });
    }

    const parsed = JSON.parse(raw);
    const stat = fs.statSync(ledgerPath);
    const savedAt = stat.mtime.toISOString();

    if (parsed && parsed.initialized === false && parsed.ledger === null) {
      return res.json({
        initialized: false,
        ledger: null,
        savedAt,
        storagePath: ledgerPath,
      });
    }

    // Support direct <STATE_LEDGER> JSON on disk
    const candidate = parsed?.ledger && typeof parsed.ledger === 'object' ? parsed.ledger : parsed;
    if (!isValidLedgerPayload(candidate)) {
      return res.json({
        initialized: false,
        ledger: null,
        savedAt,
        storagePath: ledgerPath,
      });
    }

    return res.json({
      initialized: true,
      ledger: candidate,
      savedAt,
      storagePath: ledgerPath,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to read ledger from NAS path',
    });
  }
});

app.post('/api/ledger', (req, res) => {
  try {
    const incoming = req.body?.ledger ? req.body.ledger : req.body;
    if (!isValidLedgerPayload(incoming)) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid STATE_LEDGER payload: expected quitTimestamp, loans[], weeklyVapeSpend, and unitRelapseCost.',
      });
    }

    const ledgerPath = resolveSafeFile(LEDGER_FILENAME);
    const backupName = `override01-backup-${getLocalDateStamp()}.json`;
    const backupPath = resolveSafeFile(backupName);

    atomicWriteJson(ledgerPath, incoming);
    atomicWriteJson(backupPath, incoming);

    const savedAt = new Date().toISOString();
    return res.json({
      ok: true,
      savedAt,
      backupFile: backupName,
      storagePath: ledgerPath,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to write ledger to NAS path',
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  ensureStorageDir();
  console.log(
    `[OVERRIDE-01 NAS Sync] Listening on http://localhost:${PORT} -> ${STORAGE_DIR}`
  );
});
