import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { parquetWriteBuffer } from 'hyparquet-writer';
import { uploadFile, type RepoDesignation } from '@huggingface/hub';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const CANONICAL_HF_DATASET_REPO = 'Fahzan1096/Lingyun-data';
function resolveDatasetRepo(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (
    !trimmed ||
    trimmed.startsWith('hf_') ||
    !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(trimmed)
  ) {
    return CANONICAL_HF_DATASET_REPO;
  }
  return trimmed;
}
const HF_DATASET_REPO = resolveDatasetRepo(process.env.HF_DATASET_REPO);
const DEFAULT_BATCH_SIZE = Math.max(
  5,
  Math.min(500, Number(process.env.HF_PARQUET_BATCH_SIZE) || 25)
);
const ADMIN_EMAIL = 'samcheng072@gmail.com';

interface FirebaseAppletConfig {
  projectId?: string;
}

function loadProjectId(): string {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  if (!parsed.projectId) {
    throw new Error('Missing projectId in firebase-applet-config.json');
  }
  return parsed.projectId;
}

const firebaseProjectId = loadProjectId();
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseProjectId });
const adminAuth = getAuth(adminApp);

interface IncomingGameRow {
  id?: unknown;
  ownerId?: unknown;
  title?: unknown;
  result?: unknown;
  termination?: unknown;
  openingEco?: unknown;
  openingName?: unknown;
  plies?: unknown;
  playMode?: unknown;
  engineBackend?: unknown;
  engineDepth?: unknown;
  engineMovetimeMs?: unknown;
  timeControl?: unknown;
  startFen?: unknown;
  sans?: unknown;
  pgn?: unknown;
  createdAtMs?: unknown;
}

interface SanitizedGameRow {
  id: string;
  ownerId: string;
  title: string;
  result: string;
  termination: string;
  openingEco: string;
  openingName: string;
  plies: number;
  playMode: string;
  engineBackend: string;
  engineDepth: number;
  engineMovetimeMs: number;
  timeControl: string;
  startFen: string;
  sansJson: string;
  pgn: string;
  createdAtIso: string;
}

const VALID_RESULTS = new Set(['1-0', '0-1', '½-½', '*']);
const VALID_MODES = new Set(['engine-w', 'engine-b', 'local-2p', 'engine-vs-engine']);

function sanitizeGame(raw: IncomingGameRow): SanitizedGameRow | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.slice(0, 128) : '';
  const ownerId = typeof raw.ownerId === 'string' ? raw.ownerId.slice(0, 128) : '';
  const result = typeof raw.result === 'string' && VALID_RESULTS.has(raw.result) ? raw.result : '*';
  const playMode =
    typeof raw.playMode === 'string' && VALID_MODES.has(raw.playMode)
      ? raw.playMode
      : 'engine-w';
  const pgn = typeof raw.pgn === 'string' ? raw.pgn.slice(0, 12000) : '';
  if (!id || !ownerId || !pgn) return null;

  const sansArr = Array.isArray(raw.sans)
    ? raw.sans.slice(0, 500).map((s) => String(s).slice(0, 16))
    : [];
  const createdMs =
    typeof raw.createdAtMs === 'number' && Number.isFinite(raw.createdAtMs)
      ? raw.createdAtMs
      : Date.now();

  return {
    id,
    ownerId,
    title: typeof raw.title === 'string' ? raw.title.slice(0, 140) : 'Lingyun Match',
    result,
    termination: typeof raw.termination === 'string' ? raw.termination.slice(0, 120) : '',
    openingEco: typeof raw.openingEco === 'string' ? raw.openingEco.slice(0, 8) : 'A00',
    openingName:
      typeof raw.openingName === 'string' ? raw.openingName.slice(0, 120) : 'Custom',
    plies:
      typeof raw.plies === 'number' && Number.isFinite(raw.plies)
        ? Math.max(0, Math.min(500, Math.round(raw.plies)))
        : sansArr.length,
    playMode,
    engineBackend:
      typeof raw.engineBackend === 'string' ? raw.engineBackend.slice(0, 120) : 'PeSTO',
    engineDepth:
      typeof raw.engineDepth === 'number' && Number.isFinite(raw.engineDepth)
        ? Math.max(0, Math.min(20, Math.round(raw.engineDepth)))
        : 0,
    engineMovetimeMs:
      typeof raw.engineMovetimeMs === 'number' && Number.isFinite(raw.engineMovetimeMs)
        ? Math.max(0, Math.min(120000, Math.round(raw.engineMovetimeMs)))
        : 0,
    timeControl:
      typeof raw.timeControl === 'string' ? raw.timeControl.slice(0, 32) : 'unlimited',
    startFen: typeof raw.startFen === 'string' ? raw.startFen.slice(0, 120) : '',
    sansJson: JSON.stringify(sansArr),
    pgn,
    createdAtIso: new Date(createdMs).toISOString(),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/dataset/config', (_req: Request, res: Response) => {
    const hfToken = process.env.HF_TOKEN?.trim() || '';
    res.json({
      hfRepo: HF_DATASET_REPO,
      defaultThreshold: DEFAULT_BATCH_SIZE,
      hfConfigured: hfToken.length > 0,
    });
  });

  app.post('/api/dataset/compile-parquet', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer) {
      res.status(401).json({ error: 'Autentikasi Firebase diperlukan.' });
      return;
    }

    let decodedUid = '';
    let isAdmin = false;
    try {
      const decoded = await adminAuth.verifyIdToken(bearer);
      if (!decoded.email_verified) {
        res.status(403).json({ error: 'Email akun harus terverifikasi.' });
        return;
      }
      decodedUid = decoded.uid;
      isAdmin = decoded.email === ADMIN_EMAIL;
    } catch {
      res.status(401).json({ error: 'Token sesi Firebase tidak valid.' });
      return;
    }

    const hfToken = process.env.HF_TOKEN?.trim() || '';
    if (!hfToken) {
      res.status(503).json({
        error:
          'HF_TOKEN belum diatur pada Secrets server. Gim tetap tersimpan aman di Firestore.',
      });
      return;
    }

    const body = req.body as { games?: unknown };
    if (!Array.isArray(body?.games) || body.games.length === 0) {
      res.status(400).json({ error: 'Daftar gim untuk dikompilasi tidak boleh kosong.' });
      return;
    }
    if (body.games.length > 500) {
      res.status(400).json({ error: 'Maksimal 500 gim per batch Parquet.' });
      return;
    }

    const rows: SanitizedGameRow[] = [];
    for (const item of body.games) {
      const clean = sanitizeGame(item as IncomingGameRow);
      if (!clean) {
        res.status(400).json({ error: 'Format data gim tidak valid.' });
        return;
      }
      if (!isAdmin && clean.ownerId !== decodedUid) {
        res.status(403).json({ error: 'Tidak diizinkan mengkompilasi gim milik akun lain.' });
        return;
      }
      rows.push(clean);
    }

    try {
      const parquetBuffer = parquetWriteBuffer({
        columnData: [
          { name: 'id', type: 'STRING', data: rows.map((r) => r.id) },
          { name: 'created_at', type: 'STRING', data: rows.map((r) => r.createdAtIso) },
          { name: 'result', type: 'STRING', data: rows.map((r) => r.result) },
          { name: 'termination', type: 'STRING', data: rows.map((r) => r.termination) },
          { name: 'opening_eco', type: 'STRING', data: rows.map((r) => r.openingEco) },
          { name: 'opening_name', type: 'STRING', data: rows.map((r) => r.openingName) },
          { name: 'plies', type: 'INT32', data: rows.map((r) => r.plies) },
          { name: 'play_mode', type: 'STRING', data: rows.map((r) => r.playMode) },
          { name: 'engine_backend', type: 'STRING', data: rows.map((r) => r.engineBackend) },
          { name: 'engine_depth', type: 'INT32', data: rows.map((r) => r.engineDepth) },
          {
            name: 'engine_movetime_ms',
            type: 'INT32',
            data: rows.map((r) => r.engineMovetimeMs),
          },
          { name: 'time_control', type: 'STRING', data: rows.map((r) => r.timeControl) },
          { name: 'start_fen', type: 'STRING', data: rows.map((r) => r.startFen) },
          { name: 'sans_json', type: 'STRING', data: rows.map((r) => r.sansJson) },
          { name: 'pgn', type: 'STRING', data: rows.map((r) => r.pgn) },
        ],
      });

      const batchId = `batch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const repoPath = `data/lingyun-${stamp}-${rows.length}g-${batchId}.parquet`;
      const repo: RepoDesignation = { type: 'dataset', name: HF_DATASET_REPO };

      const uploadRes = await uploadFile({
        repo,
        accessToken: hfToken,
        file: {
          path: repoPath,
          content: new Blob([parquetBuffer], { type: 'application/octet-stream' }),
        },
        commitTitle: `Add ${rows.length} Lingyun games (${batchId})`,
      });

      const commitUrl =
        uploadRes && typeof uploadRes === 'object' && 'commit' in uploadRes
          ? String((uploadRes as { commit?: { url?: string } }).commit?.url || '')
          : '';

      res.json({
        ok: true,
        batchId,
        fileName: repoPath,
        gameCount: rows.length,
        hfRepo: HF_DATASET_REPO,
        commitUrl,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal mengunggah Parquet ke Hugging Face.';
      console.error('Parquet compile/upload error:', message);
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lingyun server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
