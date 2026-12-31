import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface SavedGameRecord {
  id: string;
  savedAt: number;
  title: string;
  result: string;
  opening: string;
  plies: number;
  backend: string;
  pgn: string;
  startFen: string;
  sans: string[];
}

const STORAGE_KEY = 'lingyun_saved_games_v1';

export function loadSavedGames(): SavedGameRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedGameRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveGameRecord(record: SavedGameRecord): SavedGameRecord[] {
  const existing = loadSavedGames();
  const next = [record, ...existing.filter((g) => g.id !== record.id)].slice(0, 40);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota limits
  }
  return next;
}

export function deleteGameRecord(id: string): SavedGameRecord[] {
  const next = loadSavedGames().filter((g) => g.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export async function downloadPgnFile(pgn: string, fileName: string): Promise<void> {
  const finalName = fileName.endsWith('.pgn') ? fileName : `${fileName}.pgn`;
  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: finalName,
      data: pgn,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({ title: finalName, url: saved.uri });
    return;
  }
  const blob = new Blob([pgn], { type: 'application/x-chess-pgn;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = finalName;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
