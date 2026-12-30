import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, HF_DATASET_REPO, OperationType } from '../firebase';

export const DEFAULT_PARQUET_THRESHOLD = 25;
const THRESHOLD_STORAGE_KEY = 'lingyun_parquet_threshold_v1';

export interface FirestoreChessGame {
  id: string;
  ownerId: string;
  title: string;
  result: '1-0' | '0-1' | '½-½' | '*';
  termination: string;
  openingEco: string;
  openingName: string;
  plies: number;
  playMode: 'engine-w' | 'engine-b' | 'local-2p' | 'engine-vs-engine';
  engineBackend: string;
  engineDepth: number;
  engineMovetimeMs: number;
  timeControl: string;
  startFen: string;
  sans: string[];
  pgn: string;
  exportedToHf: boolean;
  parquetBatchId: string;
  createdAtMs: number;
}

export interface ParquetBatchRecord {
  batchId: string;
  fileName: string;
  gameCount: number;
  hfRepo: string;
  commitUrl: string;
  createdBy: string;
  createdAtMs: number;
}

export interface ServerParquetConfig {
  hfRepo: string;
  defaultThreshold: number;
  hfConfigured: boolean;
}

export interface ParquetCompileResult {
  batchId: string;
  fileName: string;
  gameCount: number;
  hfRepo: string;
  commitUrl: string;
}

export function hasCustomParquetThreshold(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(THRESHOLD_STORAGE_KEY);
    if (!raw) return false;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 5 && parsed <= 500;
  } catch {
    return false;
  }
}

export function loadParquetThreshold(): number {
  if (typeof window === 'undefined') return DEFAULT_PARQUET_THRESHOLD;
  try {
    const raw = Number(window.localStorage.getItem(THRESHOLD_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 5 && raw <= 500) return Math.round(raw);
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PARQUET_THRESHOLD;
}

export function saveParquetThreshold(value: number): number {
  const clamped = Math.max(5, Math.min(500, Math.round(value) || DEFAULT_PARQUET_THRESHOLD));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THRESHOLD_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }
  return clamped;
}

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  if (typeof val === 'number') return val;
  return Date.now();
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

function sanitizeEco(raw: string): string {
  const trimmed = raw.trim().toUpperCase().slice(0, 3);
  return /^[A-E][0-9]{2}$/.test(trimmed) ? trimmed : 'A00';
}

function sanitizeResult(raw: string): '1-0' | '0-1' | '½-½' | '*' {
  if (raw === '1-0' || raw === '0-1' || raw === '½-½' || raw === '*') return raw;
  return '*';
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (user.displayName || 'Player').slice(0, 80),
        role: 'player',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveGameToFirestore(
  user: User,
  input: {
    id?: string;
    title: string;
    result: string;
    termination: string;
    openingEco: string;
    openingName: string;
    plies: number;
    playMode: 'engine-w' | 'engine-b' | 'local-2p' | 'engine-vs-engine';
    engineBackend: string;
    engineDepth: number;
    engineMovetimeMs: number;
    timeControl: string;
    startFen: string;
    sans: string[];
    pgn: string;
  }
): Promise<FirestoreChessGame> {
  const gameId = sanitizeId(
    input.id || `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );
  const path = `games/${gameId}`;

  const payload = {
    ownerId: user.uid,
    title: (input.title || 'Lingyun Match').slice(0, 140),
    result: sanitizeResult(input.result),
    termination: (input.termination || '').slice(0, 120),
    openingEco: sanitizeEco(input.openingEco),
    openingName: (input.openingName || 'Custom').slice(0, 120),
    plies: Math.max(0, Math.min(500, Math.round(input.plies))),
    playMode: input.playMode,
    engineBackend: (input.engineBackend || 'PeSTO').slice(0, 120),
    engineDepth: Math.max(0, Math.min(20, Math.round(input.engineDepth))),
    engineMovetimeMs: Math.max(0, Math.min(120000, Math.round(input.engineMovetimeMs))),
    timeControl: (input.timeControl || 'unlimited').slice(0, 32),
    startFen: (
      input.startFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    ).slice(0, 120),
    sans: input.sans.slice(0, 500).map((m) => String(m).slice(0, 16)),
    pgn: (input.pgn || '*').slice(0, 12000),
    exportedToHf: false,
    parquetBatchId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'games', gameId), payload);
    return {
      id: gameId,
      ...payload,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserGamesFromFirestore(uid: string): Promise<FirestoreChessGame[]> {
  const path = 'games';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const list: FirestoreChessGame[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ''),
        title: String(data.title ?? ''),
        result: sanitizeResult(String(data.result ?? '*')),
        termination: String(data.termination ?? ''),
        openingEco: String(data.openingEco ?? 'A00'),
        openingName: String(data.openingName ?? 'Custom'),
        plies: Number(data.plies ?? 0),
        playMode: (data.playMode ?? 'engine-w') as FirestoreChessGame['playMode'],
        engineBackend: String(data.engineBackend ?? 'PeSTO'),
        engineDepth: Number(data.engineDepth ?? 0),
        engineMovetimeMs: Number(data.engineMovetimeMs ?? 0),
        timeControl: String(data.timeControl ?? 'unlimited'),
        startFen: String(data.startFen ?? ''),
        sans: Array.isArray(data.sans) ? data.sans.map(String) : [],
        pgn: String(data.pgn ?? ''),
        exportedToHf: Boolean(data.exportedToHf),
        parquetBatchId: String(data.parquetBatchId ?? ''),
        createdAtMs: toMillis(data.createdAt),
      };
    });
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadPendingGamesForExport(
  uid: string,
  isAdmin: boolean,
  maxItems = 100
): Promise<FirestoreChessGame[]> {
  const path = 'games';
  try {
    const q = isAdmin
      ? query(collection(db, path), where('exportedToHf', '==', false), limit(maxItems))
      : query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          title: String(data.title ?? ''),
          result: sanitizeResult(String(data.result ?? '*')),
          termination: String(data.termination ?? ''),
          openingEco: String(data.openingEco ?? 'A00'),
          openingName: String(data.openingName ?? 'Custom'),
          plies: Number(data.plies ?? 0),
          playMode: (data.playMode ?? 'engine-w') as FirestoreChessGame['playMode'],
          engineBackend: String(data.engineBackend ?? 'PeSTO'),
          engineDepth: Number(data.engineDepth ?? 0),
          engineMovetimeMs: Number(data.engineMovetimeMs ?? 0),
          timeControl: String(data.timeControl ?? 'unlimited'),
          startFen: String(data.startFen ?? ''),
          sans: Array.isArray(data.sans) ? data.sans.map(String) : [],
          pgn: String(data.pgn ?? ''),
          exportedToHf: Boolean(data.exportedToHf),
          parquetBatchId: String(data.parquetBatchId ?? ''),
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .filter((g) => !g.exportedToHf)
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteGameFromFirestore(gameId: string): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await deleteDoc(doc(db, 'games', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadParquetBatches(
  uid: string,
  isAdmin: boolean
): Promise<ParquetBatchRecord[]> {
  const path = 'parquet_batches';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('createdBy', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          batchId: String(data.batchId ?? d.id),
          fileName: String(data.fileName ?? ''),
          gameCount: Number(data.gameCount ?? 0),
          hfRepo: String(data.hfRepo ?? HF_DATASET_REPO),
          commitUrl: String(data.commitUrl ?? ''),
          createdBy: String(data.createdBy ?? ''),
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchServerParquetConfig(): Promise<ServerParquetConfig | null> {
  try {
    const res = await fetch('/api/dataset/config');
    if (!res.ok) return null;
    return (await res.json()) as ServerParquetConfig;
  } catch {
    return null;
  }
}

export async function compileAndUploadParquetBatch(
  user: User,
  games: FirestoreChessGame[]
): Promise<ParquetCompileResult> {
  if (games.length === 0) {
    throw new Error('Tidak ada gim tertunda untuk dikompilasi.');
  }

  const idToken = await user.getIdToken();
  const res = await fetch('/api/dataset/compile-parquet', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ games }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    error?: string;
    batchId?: string;
    fileName?: string;
    gameCount?: number;
    hfRepo?: string;
    commitUrl?: string;
  };

  if (!res.ok || !payload.batchId || !payload.fileName) {
    throw new Error(payload.error || `Gagal kompilasi/upload Parquet (HTTP ${res.status}).`);
  }

  const targetRepo = (payload.hfRepo || HF_DATASET_REPO).trim();
  const batchPath = `parquet_batches/${payload.batchId}`;
  try {
    await setDoc(doc(db, 'parquet_batches', payload.batchId), {
      batchId: payload.batchId,
      fileName: payload.fileName.slice(0, 180),
      gameCount: payload.gameCount ?? games.length,
      hfRepo: targetRepo,
      commitUrl: (payload.commitUrl || '').slice(0, 300),
      createdBy: user.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, batchPath);
  }

  // Mark exported games in Firestore batches (max 450 writes per Firestore batch)
  const chunkSize = 400;
  for (let i = 0; i < games.length; i += chunkSize) {
    const slice = games.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const g of slice) {
      batch.update(doc(db, 'games', g.id), {
        exportedToHf: true,
        parquetBatchId: payload.batchId,
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'games');
    }
  }

  return {
    batchId: payload.batchId,
    fileName: payload.fileName,
    gameCount: payload.gameCount ?? games.length,
    hfRepo: targetRepo,
    commitUrl: payload.commitUrl || '',
  };
}
