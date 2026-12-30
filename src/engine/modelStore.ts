// Multi-model IndexedDB library for selectively cached local .ly1 NNUE weights.
// Users can store one or multiple chosen .ly1 files locally and switch with 1 click
// without downloading all models.

const DB_NAME = 'lingyun_local_models';
const DB_VERSION = 2;
const LEGACY_STORE = 'models';
const LIBRARY_STORE = 'library';
const META_STORE = 'meta';
const LEGACY_ACTIVE_KEY = 'active_ly1';
const ACTIVE_ID_KEY = 'active_model_id';

export const BUILTIN_PESTO_ID = 'pesto-builtin';

export type ModelSourceKind = 'local-file' | 'remote-url' | 'generated';

export interface CachedModelSummary {
  id: string;
  catalogId?: string;
  fileName: string;
  variantLabel: string;
  sizeBytes: number;
  checksumHex: string;
  source: ModelSourceKind;
  sourceUrl?: string;
  savedAt: number;
}

export interface CachedModelRecord extends CachedModelSummary {
  buffer: ArrayBuffer;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(LEGACY_STORE)) {
        db.createObjectStore(LEGACY_STORE);
      }
      if (!db.objectStoreNames.contains(LIBRARY_STORE)) {
        db.createObjectStore(LIBRARY_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open local IndexedDB'));
  });
}

function toSummary(rec: CachedModelRecord): CachedModelSummary {
  return {
    id: rec.id,
    catalogId: rec.catalogId,
    fileName: rec.fileName,
    variantLabel: rec.variantLabel,
    sizeBytes: rec.sizeBytes,
    checksumHex: rec.checksumHex,
    source: rec.source,
    sourceUrl: rec.sourceUrl,
    savedAt: rec.savedAt,
  };
}

export async function listCachedModels(): Promise<CachedModelSummary[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(LIBRARY_STORE, 'readonly');
      const req = tx.objectStore(LIBRARY_STORE).getAll();
      req.onsuccess = () => {
        db.close();
        const rows = ((req.result as CachedModelRecord[] | undefined) ?? []).map(toSummary);
        rows.sort((a, b) => b.savedAt - a.savedAt);
        resolve(rows);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to list cached models'));
      };
    });
  } catch {
    return [];
  }
}

export async function saveCachedModel(record: CachedModelRecord): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([LIBRARY_STORE, META_STORE], 'readwrite');
    tx.objectStore(LIBRARY_STORE).put(record);
    tx.objectStore(META_STORE).put(record.id, ACTIVE_ID_KEY);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save model into local library'));
    };
  });
}

export async function getCachedModel(id: string): Promise<CachedModelRecord | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(LIBRARY_STORE, 'readonly');
      const req = tx.objectStore(LIBRARY_STORE).get(id);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as CachedModelRecord | undefined) ?? null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to read cached model'));
      };
    });
  } catch {
    return null;
  }
}

export async function deleteCachedModel(id: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([LIBRARY_STORE, META_STORE], 'readwrite');
      tx.objectStore(LIBRARY_STORE).delete(id);
      const activeReq = tx.objectStore(META_STORE).get(ACTIVE_ID_KEY);
      activeReq.onsuccess = () => {
        if (activeReq.result === id) {
          tx.objectStore(META_STORE).put(BUILTIN_PESTO_ID, ACTIVE_ID_KEY);
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to delete cached model'));
      };
    });
  } catch {
    // Ignore storage deletion errors
  }
}

export async function getActiveModelId(): Promise<string> {
  if (typeof indexedDB === 'undefined') return BUILTIN_PESTO_ID;
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const req = tx.objectStore(META_STORE).get(ACTIVE_ID_KEY);
      req.onsuccess = () => {
        db.close();
        const val = req.result as string | undefined;
        resolve(val || BUILTIN_PESTO_ID);
      };
      req.onerror = () => {
        db.close();
        resolve(BUILTIN_PESTO_ID);
      };
    });
  } catch {
    return BUILTIN_PESTO_ID;
  }
}

export async function setActiveModelId(id: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readwrite');
      tx.objectStore(META_STORE).put(id, ACTIVE_ID_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to update active model ID'));
      };
    });
  } catch {
    // Ignore meta write errors
  }
}

// Legacy migration helper: if a v1 single-slot model exists, return it once so boot can migrate it.
export async function loadLegacyActiveModel(): Promise<{
  fileName: string;
  buffer: ArrayBuffer;
  savedAt: number;
} | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      if (!db.objectStoreNames.contains(LEGACY_STORE)) {
        db.close();
        resolve(null);
        return;
      }
      const tx = db.transaction(LEGACY_STORE, 'readwrite');
      const store = tx.objectStore(LEGACY_STORE);
      const req = store.get(LEGACY_ACTIVE_KEY);
      req.onsuccess = () => {
        const result = req.result as
          | { fileName: string; buffer: ArrayBuffer; savedAt: number }
          | undefined;
        if (result) {
          store.delete(LEGACY_ACTIVE_KEY);
        }
        tx.oncomplete = () => {
          db.close();
          resolve(result ?? null);
        };
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}
