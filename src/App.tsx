import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  Bookmark,
  BookmarkCheck,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  FlipVertical2,
  FolderOpen,
  Heart,
  Lightbulb,
  Moon,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Square as StopIcon,
  Sun,
  Swords,
  Microscope,
  Cpu,
  Trash2,
  Volume2,
  VolumeX,
  Flag,
} from 'lucide-react';
import {
  BOARD_PALETTES,
  ChessBoard,
  type BoardArrow,
  type BoardTheme,
} from './components/ChessBoard';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { EvalGraph } from './components/EvalGraph';
import { ThreatInspector } from './components/ThreatInspector';
import { ModelStudio } from './components/ModelStudio';
import { SettingsView, type SettingsSectionId } from './components/SettingsView';
import { SupportHub, type SupportTabId } from './components/SupportHub';
import { PositionEditor, type EditorBrush } from './components/PositionEditor';
import { ADMIN_EMAIL, auth, googleProvider, HF_DATASET_REPO } from './firebase';
import {
  BUILTIN_PESTO_ID,
  deleteCachedModel,
  getActiveModelId,
  getCachedModel,
  listCachedModels,
  loadLegacyActiveModel,
  saveCachedModel,
  setActiveModelId,
  type CachedModelSummary,
  type ModelSourceKind,
} from './engine/modelStore';
import {
  compileAndUploadParquetBatch,
  deleteGameFromFirestore,
  ensureUserProfile,
  fetchServerParquetConfig,
  hasCustomParquetThreshold,
  loadParquetBatches,
  loadParquetThreshold,
  loadPendingGamesForExport,
  loadUserGamesFromFirestore,
  saveGameToFirestore,
  saveParquetThreshold,
  type FirestoreChessGame,
  type ParquetBatchRecord,
} from './engine/firestoreGames';
import {
  deleteGameRecord,
  downloadPgnFile,
  loadSavedGames,
  saveGameRecord,
  type SavedGameRecord,
} from './engine/gameArchive';
import { CURATED_POSITIONS, detectOpening } from './engine/openings';
import { playChessSound } from './engine/sound';
import { TRANSLATIONS, type LangCode } from './i18n';
import type {
  EngineOptions,
  EvalSnapshot,
  Ly1Metadata,
  PvLine,
  WorkerCommand,
  WorkerEvent,
} from './engine/types';

type TabId = 'play' | 'analyze' | 'model' | 'settings' | 'support';
type PlayMode = 'engine-w' | 'engine-b' | 'local-2p' | 'engine-vs-engine';
type TimePresetId = 'unlimited' | '1+0' | '3+2' | '5+0' | '10+5' | 'custom';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const EMPTY_BOARD_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';

const TIME_PRESETS: Record<
  Exclude<TimePresetId, 'custom'>,
  { baseSec: number; incSec: number }
> = {
  unlimited: { baseSec: 0, incSec: 0 },
  '1+0': { baseSec: 60, incSec: 0 },
  '3+2': { baseSec: 180, incSec: 2 },
  '5+0': { baseSec: 300, incSec: 0 },
  '10+5': { baseSec: 600, incSec: 5 },
};

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

function formatMs(ms: number): string {
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(ms % 1000 === 0 ? 0 : 1)}s`;
  }
  return `${ms}ms`;
}

function uciLineToSan(startFen: string, movesUci: string[]): string[] {
  const temp = new Chess(startFen);
  const out: string[] = [];
  for (const uci of movesUci) {
    if (uci.length < 4) break;
    try {
      const m = temp.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        promotion: uci.length > 4 ? (uci[4] as 'q' | 'r' | 'b' | 'n') : undefined,
      });
      if (!m) break;
      out.push(m.san);
    } catch {
      break;
    }
  }
  return out;
}

function formatScoreCp(cp: number, mateIn: number | null): string {
  if (mateIn !== null) {
    return `${mateIn > 0 ? '+' : '-'}M${Math.abs(mateIn)}`;
  }
  const sign = cp > 0 ? '+' : '';
  return `${sign}${(cp / 100).toFixed(2)}`;
}

function computeMaterial(fen: string): {
  whiteCaptured: string[];
  blackCaptured: string[];
  diff: number;
} {
  const startCounts: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const curW: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const curB: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const vals: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

  const boardPart = fen.split(' ')[0] ?? '';
  for (const ch of boardPart) {
    const low = ch.toLowerCase();
    if (!(low in startCounts)) continue;
    if (ch === ch.toUpperCase()) curW[low]++;
    else curB[low]++;
  }

  const order = ['q', 'r', 'b', 'n', 'p'] as const;
  const whiteCaptured: string[] = [];
  const blackCaptured: string[] = [];
  let wScore = 0;
  let bScore = 0;

  for (const k of order) {
    wScore += curW[k] * vals[k];
    bScore += curB[k] * vals[k];
    for (let i = 0; i < Math.max(0, startCounts[k] - curB[k]); i++) whiteCaptured.push(k);
    for (let i = 0; i < Math.max(0, startCounts[k] - curW[k]); i++) blackCaptured.push(k);
  }

  return { whiteCaptured, blackCaptured, diff: wScore - bScore };
}

function editFenSquare(fen: string, sq: string, brush: EditorBrush): string {
  const parts = fen.split(' ');
  const rows = (parts[0] ?? '8/8/8/8/8/8/8/8').split('/');
  const grid: (string | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));

  for (let r = 0; r < 8; r++) {
    let c = 0;
    for (const ch of rows[r] ?? '') {
      if (ch >= '1' && ch <= '8') c += ch.charCodeAt(0) - 48;
      else if (c < 8) {
        grid[r][c] = ch;
        c++;
      }
    }
  }

  const fileIdx = sq.charCodeAt(0) - 97;
  const rankIdx = 8 - parseInt(sq[1], 10);
  if (rankIdx >= 0 && rankIdx < 8 && fileIdx >= 0 && fileIdx < 8) {
    if (brush.kind === 'erase') {
      grid[rankIdx][fileIdx] = null;
    } else {
      const pieceChar = brush.color === 'w' ? brush.type.toUpperCase() : brush.type;
      // Clicking the same piece toggles it off for rapid editing
      grid[rankIdx][fileIdx] = grid[rankIdx][fileIdx] === pieceChar ? null : pieceChar;
    }
  }

  const newPlacement = grid
    .map((row) => {
      let str = '';
      let empty = 0;
      for (const cell of row) {
        if (!cell) empty++;
        else {
          if (empty > 0) {
            str += empty;
            empty = 0;
          }
          str += cell;
        }
      }
      if (empty > 0) str += empty;
      return str;
    })
    .join('/');

  return `${newPlacement} ${parts[1] ?? 'w'} ${parts[2] ?? '-'} - 0 1`;
}

const UNICODE_CAPTURED: Record<string, string> = {
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

export default function App() {
  // Navigation, Language & Visual Preferences
  const [activeTab, setActiveTab] = useState<TabId>('play');
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId>('appearance');
  const [supportSubTab, setSupportSubTab] = useState<SupportTabId>('support');
  const [lang, setLang] = useState<LangCode>(() => {
    if (typeof window === 'undefined') return 'id';
    const saved = window.localStorage.getItem('lingyun_lang') as LangCode | null;
    return saved && saved in TRANSLATIONS ? saved : 'id';
  });
  const t = TRANSLATIONS[lang];

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem('lingyun_theme');
    return saved ? saved === 'dark' : true;
  });
  const [boardTheme, setBoardTheme] = useState<BoardTheme>(() => {
    if (typeof window === 'undefined') return 'walnut';
    const saved = window.localStorage.getItem('lingyun_board_theme') as BoardTheme | null;
    return saved && saved in BOARD_PALETTES ? saved : 'walnut';
  });
  const [muted, setMuted] = useState<boolean>(false);
  const [showCoords, setShowCoords] = useState<boolean>(true);
  const [showEvalBar, setShowEvalBar] = useState<boolean>(true);
  const [autoQueen, setAutoQueen] = useState<boolean>(false);
  const [showLegalHints, setShowLegalHints] = useState<boolean>(true);

  // Game History State
  const [historyFens, setHistoryFens] = useState<string[]>([START_FEN]);
  const [historySans, setHistorySans] = useState<string[]>([]);
  const [historyMoves, setHistoryMoves] = useState<{ from: string; to: string }[]>([]);
  const [evalHistory, setEvalHistory] = useState<number[]>([20]);
  const [viewPly, setViewPly] = useState<number>(0);

  // Play Configuration: Custom Depth, Custom Movetime, Custom Clock, Self-Play
  const [playMode, setPlayMode] = useState<PlayMode>('engine-w');
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [customDepth, setCustomDepth] = useState<number>(4); // 0 = time-capped, 1..12 = exact depth
  const [customMovetimeMs, setCustomMovetimeMs] = useState<number>(1200); // 0 = depth-only, 100..20000
  const [analyzeDepth, setAnalyzeDepth] = useState<number>(5);
  const [analyzeMovetimeMs, setAnalyzeMovetimeMs] = useState<number>(2800);
  const [showAdvancedConfig, setShowAdvancedConfig] = useState<boolean>(true);
  const [selfPlayPaused, setSelfPlayPaused] = useState<boolean>(false);

  // Clock State (Preset + Custom Fischer Minutes & Increment)
  const [timePreset, setTimePreset] = useState<TimePresetId>('5+0');
  const [customMinutes, setCustomMinutes] = useState<number>(7);
  const [customIncrement, setCustomIncrement] = useState<number>(3);
  const [clockPaused, setClockPaused] = useState<boolean>(false);
  const [whiteClock, setWhiteClock] = useState<number>(300);
  const [blackClock, setBlackClock] = useState<number>(300);

  const [resignedWinner, setResignedWinner] = useState<'w' | 'b' | null>(null);
  const [timeoutWinner, setTimeoutWinner] = useState<'w' | 'b' | null>(null);
  const [hintMove, setHintMove] = useState<{ from: string; to: string } | null>(null);

  // Firebase Auth, Firestore Archive & Automatic Parquet Batch State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [savedGames, setSavedGames] = useState<SavedGameRecord[]>(() => loadSavedGames());
  const [firestoreGames, setFirestoreGames] = useState<FirestoreChessGame[]>([]);
  const [parquetBatches, setParquetBatches] = useState<ParquetBatchRecord[]>([]);
  const [serverHfRepo, setServerHfRepo] = useState<string>(HF_DATASET_REPO);
  const [parquetThreshold, setParquetThreshold] = useState<number>(() => loadParquetThreshold());
  const [compilingParquet, setCompilingParquet] = useState<boolean>(false);
  const [parquetFeedback, setParquetFeedback] = useState<string | null>(null);
  const [showArchive, setShowArchive] = useState<boolean>(false);
  const [justSaved, setJustSaved] = useState<boolean>(false);
  const lastRecordedGameKeyRef = useRef<string | null>(null);

  // Position Editor State (Analyze)
  const [editorActive, setEditorActive] = useState<boolean>(false);
  const [editorFen, setEditorFen] = useState<string>(START_FEN);
  const [editorBrush, setEditorBrush] = useState<EditorBrush>({
    kind: 'piece',
    color: 'w',
    type: 'q',
  });
  const [editorError, setEditorError] = useState<string | null>(null);

  // Engine & Multi-Model Library State
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef<number>(0);
  const pendingPurposeRef = useRef<'play' | 'hint' | 'analyze' | null>(null);
  const pendingModelSaveRef = useRef<{
    id: string;
    fileName: string;
    buffer: ArrayBuffer;
    source: ModelSourceKind;
    catalogId?: string;
    sourceUrl?: string;
  } | null>(null);

  const [engineReady, setEngineReady] = useState(false);
  const [bookEntries, setBookEntries] = useState(0);
  const [modelMeta, setModelMeta] = useState<Ly1Metadata | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [cachedModels, setCachedModels] = useState<CachedModelSummary[]>([]);
  const [activeModelId, setActiveModelIdState] = useState<string>(BUILTIN_PESTO_ID);
  const [options, setOptions] = useState<EngineOptions>({
    hashMb: 16,
    multiPv: 3,
    showWdl: true,
    contempt: 0,
    moveOverhead: 20,
    useBook: true,
    skillLevel: 20,
    bookMaxPlies: 16,
  });

  const [evalSnapshot, setEvalSnapshot] = useState<EvalSnapshot | null>(null);
  const [pvLines, setPvLines] = useState<PvLine[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [analysisRunning, setAnalysisRunning] = useState(true);
  const [uciLog, setUciLog] = useState<string[]>([]);

  // Import/Export state
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'fen' | 'pgn' | null>(null);

  const currentFen = historyFens[viewPly] ?? START_FEN;
  const isAtLatest = viewPly === historyFens.length - 1;
  const latestFen = historyFens[historyFens.length - 1] ?? START_FEN;

  const currentChess = useMemo(() => {
    try {
      return new Chess(currentFen);
    } catch {
      return new Chess();
    }
  }, [currentFen]);

  const activeOpening = useMemo(() => detectOpening(historySans), [historySans]);

  const activeClockConfig = useMemo(() => {
    if (timePreset === 'custom') {
      return {
        baseSec: Math.max(10, Math.min(180 * 60, customMinutes * 60)),
        incSec: Math.max(0, Math.min(60, customIncrement)),
      };
    }
    return TIME_PRESETS[timePreset];
  }, [customIncrement, customMinutes, timePreset]);

  const gameOutcome = useMemo(() => {
    if (resignedWinner) {
      return {
        over: true,
        resultCode: resignedWinner === 'w' ? '1-0' : '0-1',
        title: resignedWinner === 'w' ? t.whiteWinsResign : t.blackWinsResign,
      };
    }
    if (timeoutWinner) {
      return {
        over: true,
        resultCode: timeoutWinner === 'w' ? '1-0' : '0-1',
        title: timeoutWinner === 'w' ? t.whiteWinsTime : t.blackWinsTime,
      };
    }
    const latest = new Chess(latestFen);
    if (latest.isCheckmate()) {
      const winnerIsWhite = latest.turn() === 'b';
      return {
        over: true,
        resultCode: winnerIsWhite ? '1-0' : '0-1',
        title: `${t.checkmate} · ${winnerIsWhite ? t.white : t.black} ${t.wins}`,
      };
    }
    if (latest.isStalemate()) return { over: true, resultCode: '½-½', title: t.drawStalemate };
    if (latest.isThreefoldRepetition()) {
      return { over: true, resultCode: '½-½', title: t.drawRepetition };
    }
    if (latest.isInsufficientMaterial()) {
      return { over: true, resultCode: '½-½', title: t.drawMaterial };
    }
    if (latest.isDraw()) return { over: true, resultCode: '½-½', title: t.drawFifty };
    return { over: false, resultCode: '*', title: '' };
  }, [latestFen, resignedWinner, t, timeoutWinner]);

  // Persist theme, language, board theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    window.localStorage.setItem('lingyun_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    window.localStorage.setItem('lingyun_board_theme', boardTheme);
  }, [boardTheme]);

  useEffect(() => {
    window.localStorage.setItem('lingyun_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const postWorker = useCallback((cmd: WorkerCommand, transfer?: Transferable[]) => {
    if (!workerRef.current) return;
    if (transfer) workerRef.current.postMessage(cmd, transfer);
    else workerRef.current.postMessage(cmd);
  }, []);

  const commitMove = useCallback(
    (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n'): boolean => {
      const baseFen = historyFens[viewPly] ?? START_FEN;
      const chess = new Chess(baseFen);
      let moveResult;
      try {
        moveResult = chess.move({ from: from as Square, to: to as Square, promotion });
      } catch {
        return false;
      }
      if (!moveResult) return false;

      const nextFen = chess.fen();
      const nextFens = [...historyFens.slice(0, viewPly + 1), nextFen];
      const nextSans = [...historySans.slice(0, viewPly), moveResult.san];
      const nextMoves = [
        ...historyMoves.slice(0, viewPly),
        { from: moveResult.from, to: moveResult.to },
      ];
      const nextEvals = [...evalHistory.slice(0, viewPly + 1), evalHistory[viewPly] ?? 0];

      setHistoryFens(nextFens);
      setHistorySans(nextSans);
      setHistoryMoves(nextMoves);
      setEvalHistory(nextEvals);
      setViewPly(nextFens.length - 1);
      setHintMove(null);
      setResignedWinner(null);
      setTimeoutWinner(null);

      if (activeClockConfig.incSec > 0 && timePreset !== 'unlimited') {
        if (moveResult.color === 'w') setWhiteClock((c) => c + activeClockConfig.incSec);
        else setBlackClock((c) => c + activeClockConfig.incSec);
      }

      if (chess.isGameOver()) playChessSound('end', muted);
      else if (chess.inCheck()) playChessSound('check', muted);
      else if (moveResult.san.startsWith('O-O')) playChessSound('castle', muted);
      else if (moveResult.captured) playChessSound('capture', muted);
      else playChessSound('move', muted);

      return true;
    },
    [
      activeClockConfig.incSec,
      evalHistory,
      historyFens,
      historyMoves,
      historySans,
      muted,
      timePreset,
      viewPly,
    ]
  );

  const commitMoveRef = useRef(commitMove);
  commitMoveRef.current = commitMove;

  // Boot Local Lingyun Web Worker + load Perfect2023.bin + restore cached .ly1
  useEffect(() => {
    const worker = new Worker(new URL('./engine/lingyun.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    worker.onmessage = (ev: MessageEvent<WorkerEvent>) => {
      const msg = ev.data;
      switch (msg.type) {
        case 'ready': {
          setEngineReady(true);
          setBookEntries(msg.bookEntries);
          break;
        }
        case 'model_loaded': {
          setModelMeta(msg.metadata);
          setModelError(null);
          const pending = pendingModelSaveRef.current;
          if (pending) {
            pendingModelSaveRef.current = null;
            void (async () => {
              try {
                await saveCachedModel({
                  id: pending.id,
                  catalogId: pending.catalogId,
                  fileName: msg.metadata.fileName,
                  variantLabel: msg.metadata.variantLabel,
                  sizeBytes: msg.metadata.fileLength,
                  checksumHex: msg.metadata.checksumHex,
                  source: pending.source,
                  sourceUrl: pending.sourceUrl,
                  savedAt: Date.now(),
                  buffer: pending.buffer,
                });
                setActiveModelIdState(pending.id);
                setCachedModels(await listCachedModels());
              } catch {
                // Storage quota full on small device
              }
            })();
          }
          break;
        }
        case 'model_error': {
          pendingModelSaveRef.current = null;
          setModelError(msg.error);
          break;
        }
        case 'model_unloaded': {
          setModelMeta(null);
          setModelError(null);
          setActiveModelIdState(BUILTIN_PESTO_ID);
          break;
        }
        case 'eval_result': {
          setEvalSnapshot(msg.snapshot);
          setEvalHistory((prev) => {
            const copy = [...prev];
            const idx = copy.length - 1;
            if (idx >= 0) copy[idx] = msg.snapshot.whiteEvalCp;
            return copy;
          });
          break;
        }
        case 'search_info': {
          if (msg.requestId === requestIdRef.current) {
            setPvLines(msg.lines);
          }
          break;
        }
        case 'search_done': {
          if (msg.requestId !== requestIdRef.current) break;
          setIsThinking(false);
          if (msg.lines.length > 0) {
            setPvLines(msg.lines);
          }
          const purpose = pendingPurposeRef.current;
          pendingPurposeRef.current = null;

          if (msg.bestMove && msg.bestMove.length >= 4) {
            const from = msg.bestMove.slice(0, 2);
            const to = msg.bestMove.slice(2, 4);
            const promo =
              msg.bestMove.length > 4
                ? (msg.bestMove[4] as 'q' | 'r' | 'b' | 'n')
                : undefined;

            if (purpose === 'play') {
              commitMoveRef.current(from, to, promo);
            } else if (purpose === 'hint') {
              setHintMove({ from, to });
            }
          }
          break;
        }
        case 'uci_output': {
          setUciLog((prev) => [...prev.slice(-140), ...msg.lines]);
          break;
        }
      }
    };

    const boot = async () => {
      let bookBuffer: ArrayBuffer | undefined;
      try {
        const res = await fetch('/books/Perfect2023.bin');
        if (res.ok) {
          bookBuffer = await res.arrayBuffer();
        }
      } catch {
        // Offline without cached book
      }
      worker.postMessage(
        { type: 'init', bookBuffer } satisfies WorkerCommand,
        bookBuffer ? [bookBuffer] : []
      );

      // Migrate v1 single-slot model into v2 multi-model library if present
      const legacy = await loadLegacyActiveModel();
      if (legacy) {
        const migratedId = `ly1-${Date.now()}`;
        pendingModelSaveRef.current = {
          id: migratedId,
          fileName: legacy.fileName,
          buffer: legacy.buffer.slice(0),
          source: 'local-file',
        };
        const clone = legacy.buffer.slice(0);
        worker.postMessage(
          { type: 'load_model', fileName: legacy.fileName, buffer: clone } satisfies WorkerCommand,
          [clone]
        );
        return;
      }

      const [models, savedActiveId] = await Promise.all([
        listCachedModels(),
        getActiveModelId(),
      ]);
      setCachedModels(models);
      setActiveModelIdState(savedActiveId);

      if (savedActiveId && savedActiveId !== BUILTIN_PESTO_ID) {
        const activeRec = await getCachedModel(savedActiveId);
        if (activeRec) {
          const clone = activeRec.buffer.slice(0);
          worker.postMessage(
            {
              type: 'load_model',
              fileName: activeRec.fileName,
              buffer: clone,
            } satisfies WorkerCommand,
            [clone]
          );
        } else {
          setActiveModelIdState(BUILTIN_PESTO_ID);
          await setActiveModelId(BUILTIN_PESTO_ID);
        }
      }
    };

    void boot();

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // Static evaluation refresh
  useEffect(() => {
    if (!engineReady || editorActive) return;
    postWorker({ type: 'evaluate', fen: currentFen });
  }, [currentFen, editorActive, engineReady, modelMeta, postWorker]);

  // Automatic engine move trigger in Play Mode (including Engine vs Engine self-play!)
  useEffect(() => {
    if (!engineReady || activeTab !== 'play' || !isAtLatest || gameOutcome.over) return;
    if (playMode === 'local-2p') return;
    if (playMode === 'engine-vs-engine' && selfPlayPaused) return;

    const isEngineTurn =
      playMode === 'engine-vs-engine' ||
      (playMode === 'engine-w' && currentChess.turn() === 'b') ||
      (playMode === 'engine-b' && currentChess.turn() === 'w');

    if (!isEngineTurn) return;

    const delayMs = playMode === 'engine-vs-engine' ? 420 : 240;
    const timer = window.setTimeout(() => {
      const reqId = ++requestIdRef.current;
      pendingPurposeRef.current = 'play';
      setIsThinking(true);
      postWorker({
        type: 'search',
        requestId: reqId,
        fen: currentFen,
        depth: customDepth,
        movetimeMs: customMovetimeMs,
        multiPv: 1,
        useBook: options.useBook,
        plyNumber: historySans.length,
        skillLevel: options.skillLevel,
      });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    activeTab,
    currentChess,
    currentFen,
    customDepth,
    customMovetimeMs,
    engineReady,
    gameOutcome.over,
    historySans.length,
    isAtLatest,
    options.skillLevel,
    options.useBook,
    playMode,
    postWorker,
    selfPlayPaused,
  ]);

  // MultiPV Analysis trigger with custom depth & custom think time
  useEffect(() => {
    if (!engineReady || activeTab !== 'analyze' || !analysisRunning || editorActive) return;
    if (currentChess.isGameOver()) {
      setPvLines([]);
      setIsThinking(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    pendingPurposeRef.current = 'analyze';
    setIsThinking(true);
    postWorker({
      type: 'search',
      requestId: reqId,
      fen: currentFen,
      depth: analyzeDepth,
      movetimeMs: analyzeMovetimeMs,
      multiPv: options.multiPv,
      useBook: false,
      skillLevel: 20,
    });

    return () => {
      postWorker({ type: 'stop' });
    };
  }, [
    activeTab,
    analysisRunning,
    analyzeDepth,
    analyzeMovetimeMs,
    currentChess,
    currentFen,
    editorActive,
    engineReady,
    modelMeta,
    options.multiPv,
    postWorker,
  ]);

  // Countdown clock in timed Play games
  useEffect(() => {
    if (
      activeTab !== 'play' ||
      timePreset === 'unlimited' ||
      clockPaused ||
      gameOutcome.over ||
      historySans.length === 0 ||
      !isAtLatest
    ) {
      return;
    }

    const id = window.setInterval(() => {
      if (currentChess.turn() === 'w') {
        setWhiteClock((prev) => Math.max(0, prev - 1));
      } else {
        setBlackClock((prev) => Math.max(0, prev - 1));
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [
    activeTab,
    clockPaused,
    currentChess,
    gameOutcome.over,
    historySans.length,
    isAtLatest,
    muted,
    timePreset,
  ]);

  // Apply timeout once when a side's clock reaches zero.
  useEffect(() => {
    if (
      activeTab !== 'play' ||
      timePreset === 'unlimited' ||
      clockPaused ||
      gameOutcome.over ||
      timeoutWinner !== null ||
      historySans.length === 0 ||
      !isAtLatest
    ) {
      return;
    }
    if (whiteClock === 0) {
      setTimeoutWinner('b');
      playChessSound('end', muted);
    } else if (blackClock === 0) {
      setTimeoutWinner('w');
      playChessSound('end', muted);
    }
  }, [
    activeTab,
    blackClock,
    clockPaused,
    gameOutcome.over,
    historySans.length,
    isAtLatest,
    muted,
    timePreset,
    timeoutWinner,
    whiteClock,
  ]);

  // Keyboard arrow navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        editorActive ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') setViewPly((p) => Math.max(0, p - 1));
      else if (e.key === 'ArrowRight') setViewPly((p) => Math.min(historyFens.length - 1, p + 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorActive, historyFens.length]);

  const startNewGame = useCallback(
    (nextMode?: PlayMode, nextTime?: TimePresetId, baseOverrideSec?: number) => {
      const m = nextMode ?? playMode;
      const tp = nextTime ?? timePreset;
      postWorker({ type: 'stop' });
      requestIdRef.current++;
      pendingPurposeRef.current = null;
      setIsThinking(false);
      setEditorActive(false);
      setHistoryFens([START_FEN]);
      setHistorySans([]);
      setHistoryMoves([]);
      setEvalHistory([20]);
      setViewPly(0);
      setPvLines([]);
      setHintMove(null);
      setResignedWinner(null);
      setTimeoutWinner(null);
      setClockPaused(false);
      setSelfPlayPaused(false);

      const base =
        baseOverrideSec !== undefined
          ? baseOverrideSec
          : tp === 'custom'
            ? Math.max(10, customMinutes * 60)
            : TIME_PRESETS[tp].baseSec;
      setWhiteClock(base);
      setBlackClock(base);

      if (m === 'engine-b') setOrientation('b');
      else if (m === 'engine-w') setOrientation('w');
      postWorker({ type: 'uci_command', command: 'ucinewgame', currentFen: START_FEN });
    },
    [customMinutes, playMode, postWorker, timePreset]
  );

  const loadPositionFen = useCallback(
    (fen: string) => {
      try {
        const c = new Chess(fen);
        postWorker({ type: 'stop' });
        requestIdRef.current++;
        pendingPurposeRef.current = null;
        setIsThinking(false);
        setHistoryFens([c.fen()]);
        setHistorySans([]);
        setHistoryMoves([]);
        setEvalHistory([0]);
        setViewPly(0);
        setHintMove(null);
        setResignedWinner(null);
        setTimeoutWinner(null);
        setEditorActive(false);
        return true;
      } catch {
        return false;
      }
    },
    [postWorker]
  );

  const handleUndo = () => {
    if (viewPly === 0) return;
    postWorker({ type: 'stop' });
    requestIdRef.current++;
    pendingPurposeRef.current = null;
    setIsThinking(false);
    const stepBack =
      playMode === 'local-2p' || playMode === 'engine-vs-engine' ? 1 : Math.min(2, viewPly);
    const targetPly = Math.max(0, viewPly - stepBack);
    setHistoryFens((prev) => prev.slice(0, targetPly + 1));
    setHistorySans((prev) => prev.slice(0, targetPly));
    setHistoryMoves((prev) => prev.slice(0, targetPly));
    setEvalHistory((prev) => prev.slice(0, targetPly + 1));
    setViewPly(targetPly);
    setHintMove(null);
    setResignedWinner(null);
    setTimeoutWinner(null);
  };

  const handleHint = () => {
    if (!engineReady || gameOutcome.over) return;
    const reqId = ++requestIdRef.current;
    pendingPurposeRef.current = 'hint';
    setIsThinking(true);
    postWorker({
      type: 'search',
      requestId: reqId,
      fen: currentFen,
      depth: Math.max(3, Math.min(customDepth || 4, 6)),
      movetimeMs: Math.max(600, Math.min(customMovetimeMs || 1200, 2000)),
      multiPv: 1,
      useBook: options.useBook,
      plyNumber: historySans.length,
      skillLevel: 20,
    });
  };

  const buildCurrentPgn = (): string => {
    const startFen = historyFens[0] ?? START_FEN;
    const c = new Chess(startFen);
    for (const san of historySans) {
      try {
        c.move(san);
      } catch {
        break;
      }
    }
    c.setHeader('Event', 'Lingyun Local Match');
    c.setHeader('Date', new Date().toISOString().slice(0, 10));
    c.setHeader('White', playMode === 'engine-b' ? 'Lingyun' : 'Player');
    c.setHeader('Black', playMode === 'engine-w' ? 'Lingyun' : 'Player');
    c.setHeader('Result', gameOutcome.resultCode);
    if (activeOpening) c.setHeader('Opening', `${activeOpening.eco} ${activeOpening.name}`);
    return c.pgn();
  };

  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);

  const refreshCloudState = useCallback(
    async (activeUser: User) => {
      const adminFlag = Boolean(activeUser.emailVerified && activeUser.email === ADMIN_EMAIL);
      await ensureUserProfile(activeUser);
      const [games, batches] = await Promise.all([
        loadUserGamesFromFirestore(activeUser.uid),
        loadParquetBatches(activeUser.uid, adminFlag),
      ]);
      setFirestoreGames(games);
      setParquetBatches(batches);
    },
    []
  );

  // Sync dataset repository & default batch threshold from server environment
  useEffect(() => {
    let active = true;
    void fetchServerParquetConfig().then((cfg) => {
      if (!active || !cfg) return;
      const repoCandidate = (cfg.hfRepo || '').trim();
      if (
        repoCandidate &&
        !repoCandidate.startsWith('hf_') &&
        /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repoCandidate)
      ) {
        setServerHfRepo(repoCandidate);
      }
      if (
        !hasCustomParquetThreshold() &&
        Number.isFinite(cfg.defaultThreshold) &&
        cfg.defaultThreshold >= 5 &&
        cfg.defaultThreshold <= 500
      ) {
        setParquetThreshold(Math.round(cfg.defaultThreshold));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to Firebase Auth state and load user's Firestore archive
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void refreshCloudState(nextUser).catch((err) => {
          console.error(err);
        });
      } else {
        setFirestoreGames([]);
        setParquetBatches([]);
      }
    });
    return unsub;
  }, [refreshCloudState]);

  const handleSignInGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setParquetFeedback(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleChangeParquetThreshold = (nextVal: number) => {
    setParquetThreshold(saveParquetThreshold(nextVal));
  };

  const handleCompileAndUploadNow = useCallback(
    async (overrideUser?: User) => {
      const targetUser = overrideUser ?? user;
      if (!targetUser || compilingParquet) return;
      const adminFlag = Boolean(targetUser.emailVerified && targetUser.email === ADMIN_EMAIL);

      setCompilingParquet(true);
      setParquetFeedback(null);
      try {
        const pending = await loadPendingGamesForExport(targetUser.uid, adminFlag, 200);
        if (pending.length === 0) {
          setParquetFeedback('Tidak ada gim tertunda di Firestore.');
          return;
        }
        const res = await compileAndUploadParquetBatch(targetUser, pending);
        setParquetFeedback(
          `${res.gameCount} gim dikompilasi & diunggah ke ${res.hfRepo} (${res.fileName})`
        );
        await refreshCloudState(targetUser);
      } catch (err) {
        setParquetFeedback(
          err instanceof Error ? err.message : 'Gagal mengunggah Parquet ke Hugging Face.'
        );
      } finally {
        setCompilingParquet(false);
      }
    },
    [compilingParquet, refreshCloudState, user]
  );

  const handleSaveCurrentGame = async () => {
    if (historySans.length === 0) return;
    const pgn = buildCurrentPgn();
    const record: SavedGameRecord = {
      id: `game-${Date.now()}`,
      savedAt: Date.now(),
      title: activeOpening
        ? `${activeOpening.eco} ${activeOpening.name}`
        : `Local Match (${historySans.length} plies)`,
      result: gameOutcome.resultCode,
      opening: activeOpening?.name ?? 'Custom / Unclassified',
      plies: historySans.length,
      backend: modelMeta ? modelMeta.fileName : 'PeSTO PSQT',
      pgn,
      startFen: historyFens[0] ?? START_FEN,
      sans: [...historySans],
    };
    setSavedGames(saveGameRecord(record));
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);

    if (authReady && user) {
      try {
        await saveGameToFirestore(user, {
          id: record.id,
          title: record.title,
          result: record.result,
          termination: gameOutcome.title || 'Saved manually',
          openingEco: activeOpening?.eco ?? 'A00',
          openingName: record.opening,
          plies: record.plies,
          playMode,
          engineBackend: record.backend,
          engineDepth: customDepth,
          engineMovetimeMs: customMovetimeMs,
          timeControl:
            timePreset === 'custom' ? `${customMinutes}+${customIncrement}` : timePreset,
          startFen: record.startFen,
          sans: record.sans,
          pgn: record.pgn,
        });
        await refreshCloudState(user);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleLoadSavedGame = (rec: SavedGameRecord) => {
    const replay = new Chess(rec.startFen || START_FEN);
    const fens = [replay.fen()];
    const sans: string[] = [];
    const coords: { from: string; to: string }[] = [];
    for (const san of rec.sans) {
      try {
        const m = replay.move(san);
        if (!m) break;
        fens.push(replay.fen());
        sans.push(m.san);
        coords.push({ from: m.from, to: m.to });
      } catch {
        break;
      }
    }
    setHistoryFens(fens);
    setHistorySans(sans);
    setHistoryMoves(coords);
    setEvalHistory(new Array(fens.length).fill(0));
    setViewPly(fens.length - 1);
    setResignedWinner(null);
    setTimeoutWinner(null);
    setShowArchive(false);
    setActiveTab('analyze');
  };

  // Automatically archive finished games to Firestore & trigger Parquet compile+HF upload when threshold is reached
  useEffect(() => {
    if (!gameOutcome.over || historySans.length === 0) return;

    const dedupeKey = `${historyFens[0]}::${historySans.join(',')}::${gameOutcome.resultCode}`;
    if (lastRecordedGameKeyRef.current === dedupeKey) return;
    lastRecordedGameKeyRef.current = dedupeKey;

    if (!authReady || !user) return;

    const pgn = buildCurrentPgn();
    void (async () => {
      try {
        await saveGameToFirestore(user, {
          title: activeOpening
            ? `${activeOpening.eco} ${activeOpening.name}`
            : `Local Match (${historySans.length} plies)`,
          result: gameOutcome.resultCode,
          termination: gameOutcome.title,
          openingEco: activeOpening?.eco ?? 'A00',
          openingName: activeOpening?.name ?? 'Custom / Unclassified',
          plies: historySans.length,
          playMode,
          engineBackend: modelMeta ? modelMeta.fileName : 'PeSTO PSQT',
          engineDepth: customDepth,
          engineMovetimeMs: customMovetimeMs,
          timeControl:
            timePreset === 'custom' ? `${customMinutes}+${customIncrement}` : timePreset,
          startFen: historyFens[0] ?? START_FEN,
          sans: [...historySans],
          pgn,
        });

        const pending = await loadPendingGamesForExport(user.uid, isAdmin, parquetThreshold + 20);
        if (pending.length >= parquetThreshold && navigator.onLine) {
          const batchSlice = pending.slice(0, parquetThreshold);
          await compileAndUploadParquetBatch(user, batchSlice);
        }
        await refreshCloudState(user);
      } catch (err) {
        console.error(err);
      }
    })();
  }, [
    activeOpening,
    authReady,
    customDepth,
    customIncrement,
    customMinutes,
    customMovetimeMs,
    gameOutcome.over,
    gameOutcome.resultCode,
    gameOutcome.title,
    historyFens,
    historySans,
    isAdmin,
    modelMeta,
    parquetThreshold,
    playMode,
    refreshCloudState,
    timePreset,
    user,
  ]);

  const combinedArchiveGames = useMemo<SavedGameRecord[]>(() => {
    if (!user || firestoreGames.length === 0) return savedGames;
    const fromCloud: SavedGameRecord[] = firestoreGames.map((fg) => ({
      id: fg.id,
      savedAt: fg.createdAtMs,
      title: fg.title,
      result: fg.result,
      opening: fg.openingName,
      plies: fg.plies,
      backend: fg.engineBackend,
      pgn: fg.pgn,
      startFen: fg.startFen,
      sans: fg.sans,
    }));
    const cloudIds = new Set(fromCloud.map((c) => c.id));
    return [...fromCloud, ...savedGames.filter((l) => !cloudIds.has(l.id))];
  }, [firestoreGames, savedGames, user]);

  const handleLoadModelFile = async (
    fileName: string,
    buffer: ArrayBuffer,
    meta?: { source?: ModelSourceKind; catalogId?: string; sourceUrl?: string }
  ) => {
    setModelError(null);
    const id = meta?.catalogId ? `catalog-${meta.catalogId}` : `ly1-${Date.now()}`;
    pendingModelSaveRef.current = {
      id,
      fileName,
      buffer: buffer.slice(0),
      source: meta?.source ?? 'local-file',
      catalogId: meta?.catalogId,
      sourceUrl: meta?.sourceUrl,
    };
    const workerCopy = buffer.slice(0);
    postWorker({ type: 'load_model', fileName, buffer: workerCopy }, [workerCopy]);
  };

  const handleActivateCachedModel = async (id: string) => {
    setModelError(null);
    const rec = await getCachedModel(id);
    if (!rec) return;
    pendingModelSaveRef.current = null;
    setActiveModelIdState(id);
    await setActiveModelId(id);
    const workerCopy = rec.buffer.slice(0);
    postWorker({ type: 'load_model', fileName: rec.fileName, buffer: workerCopy }, [workerCopy]);
  };

  const handleDeleteCachedModel = async (id: string) => {
    await deleteCachedModel(id);
    const nextList = await listCachedModels();
    setCachedModels(nextList);
    if (activeModelId === id) {
      postWorker({ type: 'unload_model' });
      setActiveModelIdState(BUILTIN_PESTO_ID);
      await setActiveModelId(BUILTIN_PESTO_ID);
    }
  };

  const handleSelectBuiltInPesto = async () => {
    postWorker({ type: 'unload_model' });
    setActiveModelIdState(BUILTIN_PESTO_ID);
    await setActiveModelId(BUILTIN_PESTO_ID);
  };

  const handleUpdateOptions = (patch: Partial<EngineOptions>) => {
    setOptions((prev) => {
      const next = { ...prev, ...patch };
      postWorker({ type: 'set_options', options: next });
      return next;
    });
  };

  const handleSendUci = (command: string) => {
    setUciLog((prev) => [...prev.slice(-140), `> ${command}`]);
    postWorker({ type: 'uci_command', command, currentFen });
  };

  const handleImportPosition = () => {
    const text = importText.trim();
    if (!text) return;
    setImportError(null);

    if (text.includes('/') && text.split(/\s+/).length >= 4 && !text.includes('1.')) {
      if (loadPositionFen(text)) {
        setImportText('');
      } else {
        setImportError('Invalid FEN string.');
      }
      return;
    }

    try {
      const parsed = new Chess();
      parsed.loadPgn(text);
      const moves = parsed.history({ verbose: true });
      const replay = new Chess();
      const fens = [replay.fen()];
      const sans: string[] = [];
      const coords: { from: string; to: string }[] = [];
      for (const m of moves) {
        replay.move(m);
        fens.push(replay.fen());
        sans.push(m.san);
        coords.push({ from: m.from, to: m.to });
      }
      setHistoryFens(fens);
      setHistorySans(sans);
      setHistoryMoves(coords);
      setEvalHistory(new Array(fens.length).fill(0));
      setViewPly(fens.length - 1);
      setHintMove(null);
      setResignedWinner(null);
      setTimeoutWinner(null);
      setImportText('');
    } catch {
      setImportError('Could not parse input as valid FEN or PGN.');
    }
  };

  const copyExport = async (type: 'fen' | 'pgn') => {
    const text = type === 'fen' ? currentFen : buildCurrentPgn();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleEditorApply = () => {
    try {
      const validated = new Chess(editorFen);
      loadPositionFen(validated.fen());
      setEditorError(null);
    } catch {
      setEditorError('Position must have both kings (and opponent king not in check).');
    }
  };

  const boardArrows = useMemo<BoardArrow[]>(() => {
    if (editorActive) return [];
    if (activeTab === 'play' && hintMove) {
      return [{ from: hintMove.from, to: hintMove.to, color: '#B8965A', opacity: 1.0 }];
    }
    if (activeTab === 'analyze' && pvLines.length > 0) {
      return pvLines
        .filter((l) => l.movesUci[0] && l.movesUci[0].length >= 4)
        .map((l, idx) => ({
          from: l.movesUci[0].slice(0, 2),
          to: l.movesUci[0].slice(2, 4),
          color: idx === 0 ? '#B8965A' : '#64748B',
          opacity: idx === 0 ? 1.0 : 0.45,
        }));
    }
    return [];
  }, [activeTab, editorActive, hintMove, pvLines]);

  const material = useMemo(() => computeMaterial(currentFen), [currentFen]);
  const lastMove = viewPly > 0 ? historyMoves[viewPly - 1] ?? null : null;

  const boardInteractive = useMemo(() => {
    if (editorActive) return false;
    if (activeTab === 'analyze') return true;
    if (gameOutcome.over || !isAtLatest) return false;
    if (playMode === 'local-2p') return true;
    if (playMode === 'engine-vs-engine') return false;
    const humanColor = playMode === 'engine-w' ? 'w' : 'b';
    return currentChess.turn() === humanColor && !isThinking;
  }, [activeTab, currentChess, editorActive, gameOutcome.over, isAtLatest, isThinking, playMode]);

  const topEvalCp = pvLines[0]?.scoreCp ?? evalSnapshot?.whiteEvalCp ?? 0;
  const topMateIn = pvLines[0]?.mateIn ?? null;

  // Move pairs with subtle blunder/mistake delta annotations computed from evalHistory
  const movePairs = useMemo(() => {
    const pairs: {
      num: number;
      white?: string;
      black?: string;
      wPly: number;
      bPly: number;
      wTag?: string;
      bTag?: string;
    }[] = [];

    const classifySwing = (prevWhiteCp: number, nextWhiteCp: number, mover: 'w' | 'b') => {
      const loss = mover === 'w' ? prevWhiteCp - nextWhiteCp : nextWhiteCp - prevWhiteCp;
      if (loss >= 260) return '??';
      if (loss >= 140) return '?';
      if (loss <= -160) return '!';
      return '';
    };

    for (let i = 0; i < historySans.length; i += 2) {
      const wPly = i + 1;
      const bPly = i + 2;
      const wTag =
        evalHistory[wPly] !== undefined && evalHistory[wPly - 1] !== undefined
          ? classifySwing(evalHistory[wPly - 1], evalHistory[wPly], 'w')
          : '';
      const bTag =
        historySans[i + 1] && evalHistory[bPly] !== undefined && evalHistory[bPly - 1] !== undefined
          ? classifySwing(evalHistory[bPly - 1], evalHistory[bPly], 'b')
          : '';
      pairs.push({
        num: i / 2 + 1,
        white: historySans[i],
        black: historySans[i + 1],
        wPly,
        bPly,
        wTag,
        bTag,
      });
    }
    return pairs;
  }, [evalHistory, historySans]);

  const topPlayerColor = orientation === 'w' ? 'b' : 'w';
  const bottomPlayerColor = orientation;

  const getPlayerLabel = (color: 'w' | 'b') => {
    if (playMode === 'local-2p') return color === 'w' ? t.white : t.black;
    if (playMode === 'engine-vs-engine') {
      const side = color === 'w' ? t.white : t.black;
      return `Lingyun (${side})`;
    }
    const isEngine =
      (playMode === 'engine-w' && color === 'b') ||
      (playMode === 'engine-b' && color === 'w');
    if (isEngine) {
      return 'Lingyun';
    }
    return color === 'w' ? t.youWhite : t.youBlack;
  };

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'play', label: t.navPlay, icon: <Swords className="w-5 h-5" /> },
    { id: 'analyze', label: t.navAnalyze, icon: <Microscope className="w-5 h-5" /> },
    { id: 'model', label: t.navModel, icon: <Cpu className="w-5 h-5" /> },
    { id: 'settings', label: t.navSettings, icon: <Settings className="w-5 h-5" /> },
    { id: 'support', label: t.navSupport, icon: <Heart className="w-5 h-5" /> },
  ];

  const renderClockBadge = (color: 'w' | 'b') => {
    if (timePreset === 'unlimited' || activeTab !== 'play') return null;
    const sec = color === 'w' ? whiteClock : blackClock;
    const isActiveTurn = currentChess.turn() === color && !gameOutcome.over && !clockPaused;
    const isLow = sec <= 20 && sec > 0;

    return (
      <div
        className={`font-mono text-base font-semibold tabular-nums px-2.5 py-1 rounded-sm border transition-colors ${
          isLow
            ? 'border-[#C83E2B] text-[#C83E2B] bg-[#C83E2B]/12'
            : isActiveTurn
              ? 'border-[#B8965A] text-[#141C24] dark:text-[#F5F1E8] bg-[#B8965A]/12'
              : 'border-[#141C24]/12 dark:border-[#F5F1E8]/12 text-[#4E5A67] dark:text-[#B8C0CC]'
        }`}
      >
        {formatClock(sec)}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F1E8] dark:bg-[#141C24] text-[#141C24] dark:text-[#F5F1E8]">
      {/* Strictly 3-Zone Top Bar Contract (Desktop md+) & Compact Mobile Top Bar (< md) */}
      <header className="sticky top-0 z-30 h-[52px] md:h-16 border-b border-[#141C24]/12 dark:border-[#F5F1E8]/10 bg-[#F5F1E8]/95 dark:bg-[#141C24]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => {
              setEditorActive(false);
              setActiveTab('play');
            }}
            className="font-display text-2xl font-semibold tracking-tight text-[#141C24] dark:text-[#F5F1E8] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-sm"
          >
            Lingyun
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id !== 'analyze') setEditorActive(false);
                    setActiveTab(item.id);
                  }}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#B8965A] text-[#141C24] dark:text-[#F5F1E8]'
                      : 'border-transparent text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                startNewGame();
                if (activeTab !== 'play' && activeTab !== 'analyze') {
                  setActiveTab('play');
                }
              }}
              className="px-4 py-2 min-h-[38px] rounded-md bg-[#B8965A] text-[#141C24] text-xs sm:text-sm font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap shrink-0"
            >
              {t.newGame}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-20 md:pb-10">
        {(activeTab === 'play' || activeTab === 'analyze') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Column: Board & Utilities */}
            <div className="lg:col-span-7 space-y-3 max-w-[660px] w-full mx-auto lg:mx-0">
              {/* Top Player Row */}
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="min-w-0 flex items-baseline gap-2">
                  <span className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8] truncate">
                    {getPlayerLabel(topPlayerColor)}
                  </span>
                  <span className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] font-mono tabular-nums truncate">
                    {(topPlayerColor === 'w' ? material.whiteCaptured : material.blackCaptured)
                      .map((p) => UNICODE_CAPTURED[p])
                      .join('')}
                    {topPlayerColor === 'w' && material.diff > 0 ? ` +${material.diff}` : ''}
                    {topPlayerColor === 'b' && material.diff < 0 ? ` +${Math.abs(material.diff)}` : ''}
                  </span>
                </div>
                {renderClockBadge(topPlayerColor)}
              </div>

              {/* Board + Eval Bar */}
              <ChessBoard
                fen={editorActive ? editorFen : currentFen}
                orientation={orientation}
                boardTheme={boardTheme}
                interactive={boardInteractive}
                lastMove={lastMove}
                arrows={boardArrows}
                evalWhiteCp={topEvalCp}
                mateIn={topMateIn}
                showEvalBar={showEvalBar}
                showCoordinates={showCoords}
                showLegalHints={showLegalHints}
                autoQueen={autoQueen}
                editorMode={editorActive}
                onEditorSquareClick={(sq) => {
                  setEditorFen((prev) => editFenSquare(prev, sq, editorBrush));
                  setEditorError(null);
                }}
                promotionTitle={t.choosePromotion}
                cancelLabel={t.cancel}
                onMove={commitMove}
              />

              {/* Bottom Player Row */}
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="min-w-0 flex items-baseline gap-2">
                  <span className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8] truncate">
                    {getPlayerLabel(bottomPlayerColor)}
                  </span>
                  <span className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] font-mono tabular-nums truncate">
                    {(bottomPlayerColor === 'w' ? material.whiteCaptured : material.blackCaptured)
                      .map((p) => UNICODE_CAPTURED[p])
                      .join('')}
                    {bottomPlayerColor === 'w' && material.diff > 0 ? ` +${material.diff}` : ''}
                    {bottomPlayerColor === 'b' && material.diff < 0 ? ` +${Math.abs(material.diff)}` : ''}
                  </span>
                </div>
                {renderClockBadge(bottomPlayerColor)}
              </div>

              {/* Clean Board Utility Bar (Flip, Audio, Theme, Settings Shortcut & Move Stepper) */}
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[#141C24]/10 dark:border-[#F5F1E8]/10">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-md text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] hover:bg-[#141C24]/6 dark:hover:bg-[#F5F1E8]/8 transition-colors whitespace-nowrap"
                  >
                    <FlipVertical2 className="w-4 h-4" />
                    {t.flip}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-md text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] hover:bg-[#141C24]/6 dark:hover:bg-[#F5F1E8]/8 transition-colors"
                    aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsDark((d) => !d)}
                    className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-md text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] hover:bg-[#141C24]/6 dark:hover:bg-[#F5F1E8]/8 transition-colors"
                    aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  >
                    {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsSection('appearance');
                      setActiveTab('settings');
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-md text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] hover:bg-[#141C24]/6 dark:hover:bg-[#F5F1E8]/8 transition-colors whitespace-nowrap"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Tampilan
                  </button>
                </div>

                {/* History Step Controls */}
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => setViewPly(0)}
                    disabled={viewPly === 0 || editorActive}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] disabled:opacity-35 transition-colors"
                    aria-label="First move"
                  >
                    <ChevronFirst className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewPly((p) => Math.max(0, p - 1))}
                    disabled={viewPly === 0 || editorActive}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] disabled:opacity-35 transition-colors"
                    aria-label="Previous move"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewPly((p) => Math.min(historyFens.length - 1, p + 1))}
                    disabled={isAtLatest || editorActive}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] disabled:opacity-35 transition-colors"
                    aria-label="Next move"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewPly(historyFens.length - 1)}
                    disabled={isAtLatest || editorActive}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-md text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] disabled:opacity-35 transition-colors"
                    aria-label="Latest move"
                  >
                    <ChevronLast className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Contextual Play or Analyze Workstation Panel */}
            <div className="lg:col-span-5 space-y-5">
              {/* Clean Turn Status */}
              <div className="flex items-center justify-between gap-2 text-xs text-[#4E5A67] dark:text-[#B8C0CC] pb-2 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
                <span className="font-medium text-[#141C24] dark:text-[#F5F1E8]">
                  {isThinking
                    ? t.searchingLocally
                    : currentChess.turn() === 'w'
                      ? t.whiteToMove
                      : t.blackToMove}
                </span>
                {activeOpening && (
                  <span className="font-mono text-[11px] text-[#B8965A] truncate">
                    {activeOpening.eco} · {activeOpening.name}
                  </span>
                )}
              </div>

              {/* Game Over Banner */}
              {gameOutcome.over && (
                <div className="rounded-lg border border-[#B8965A]/50 bg-[#FCFBF7] dark:bg-[#181B20] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                      {gameOutcome.title}
                    </p>
                    <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] mt-0.5 tabular-nums">
                      {historySans.length} {t.pliesPlayed}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('analyze')}
                      className="px-3 py-2 min-h-[38px] rounded-md border border-[#141C24]/20 dark:border-[#F5F1E8]/20 text-xs font-medium hover:border-[#B8965A] transition-colors whitespace-nowrap"
                    >
                      {t.analyzeAction}
                    </button>
                    <button
                      type="button"
                      onClick={() => startNewGame()}
                      className="px-3.5 py-2 min-h-[38px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap"
                    >
                      {t.playAgain}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'play' ? (
                <>
                  {/* Match Controls & Custom Depth / Time Panel */}
                  <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-4 space-y-4">
                    {/* 4 Match Modes */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC]">
                        {t.opponentSide}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-md bg-[#141C24]/6 dark:bg-[#F5F1E8]/6">
                        {(
                          [
                            ['engine-w', t.playWhite],
                            ['engine-b', t.playBlack],
                            ['local-2p', t.twoPlayer],
                            ['engine-vs-engine', t.engineVsEngine],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setPlayMode(id);
                              startNewGame(id, timePreset);
                            }}
                            className={`py-2 px-1.5 rounded-sm text-xs font-medium transition-colors whitespace-nowrap truncate ${
                              playMode === id
                                ? 'bg-[#FCFBF7] dark:bg-[#141C24] text-[#141C24] dark:text-[#F5F1E8] shadow-xs'
                                : 'text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Engine Depth, Think Time & Strength Toggle */}
                    <div className="pt-1 border-t border-[#141C24]/8 dark:border-[#F5F1E8]/8">
                      <button
                        type="button"
                        onClick={() => setShowAdvancedConfig((s) => !s)}
                        className="w-full flex items-center justify-between py-1 text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#B8965A]" />
                          {t.customEngineConfig}
                        </span>
                        <span className="font-mono text-[11px] font-normal text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums">
                          {customDepth === 0 ? t.unlimitedDepth : `D${customDepth}`} ·{' '}
                          {customMovetimeMs === 0 ? t.noTimeLimit : formatMs(customMovetimeMs)} ·
                          S{options.skillLevel}
                        </span>
                      </button>

                      {showAdvancedConfig && (
                        <div className="mt-3 space-y-3.5">
                          {/* Custom Max Depth (0 = Time-capped, 1..12) */}
                          <label className="block space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                                {t.searchDepth}
                              </span>
                              <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                                {customDepth === 0 ? t.unlimitedDepth : `Depth ${customDepth}`}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={12}
                              step={1}
                              value={customDepth}
                              onChange={(e) => setCustomDepth(Number(e.target.value))}
                              className="w-full accent-[#B8965A]"
                            />
                          </label>

                          {/* Custom Movetime (0 = Depth-only, 100ms..15000ms) */}
                          <label className="block space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                                {t.moveTime}
                              </span>
                              <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                                {customMovetimeMs === 0
                                  ? t.noTimeLimit
                                  : formatMs(customMovetimeMs)}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={15000}
                              step={100}
                              value={customMovetimeMs}
                              onChange={(e) => setCustomMovetimeMs(Number(e.target.value))}
                              className="w-full accent-[#B8965A]"
                            />
                          </label>

                          {/* Custom Engine Skill Level (1..20) */}
                          <label className="block space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                                {t.strength}
                              </span>
                              <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                                {options.skillLevel === 20
                                  ? `${t.fullStrength} (20/20)`
                                  : `Level ${options.skillLevel}/20`}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={1}
                              max={20}
                              step={1}
                              value={options.skillLevel}
                              onChange={(e) =>
                                handleUpdateOptions({ skillLevel: Number(e.target.value) })
                              }
                              className="w-full accent-[#B8965A]"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Time Control Presets + Custom Fischer Clock */}
                    <div className="space-y-2 pt-2 border-t border-[#141C24]/8 dark:border-[#F5F1E8]/8">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC]">
                          {t.timeControl}
                        </p>
                        {timePreset !== 'unlimited' && historySans.length > 0 && !gameOutcome.over && (
                          <button
                            type="button"
                            onClick={() => setClockPaused((p) => !p)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#B8965A] hover:underline"
                          >
                            {clockPaused ? (
                              <>
                                <Play className="w-3 h-3" />
                                {t.resume}
                              </>
                            ) : (
                              <>
                                <Pause className="w-3 h-3" />
                                {t.pause}
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-6 gap-1 p-1 rounded-md bg-[#141C24]/6 dark:bg-[#F5F1E8]/6">
                        {(
                          ['unlimited', '1+0', '3+2', '5+0', '10+5', 'custom'] as TimePresetId[]
                        ).map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setTimePreset(key);
                              if (key !== 'custom') {
                                startNewGame(playMode, key);
                              }
                            }}
                            className={`py-1.5 rounded-sm font-mono text-[11px] tabular-nums transition-colors whitespace-nowrap ${
                              timePreset === key
                                ? 'bg-[#FCFBF7] dark:bg-[#141C24] text-[#141C24] dark:text-[#F5F1E8] font-semibold shadow-xs'
                                : 'text-[#4E5A67] dark:text-[#B8C0CC]'
                            }`}
                          >
                            {key === 'unlimited' ? '∞' : key === 'custom' ? t.customClock : key}
                          </button>
                        ))}
                      </div>

                      {timePreset === 'custom' && (
                        <div className="grid grid-cols-3 gap-2 pt-1 items-end">
                          <label className="space-y-1">
                            <span className="block text-[11px] text-[#4E5A67] dark:text-[#B8C0CC]">
                              {t.minutes}
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={180}
                              value={customMinutes}
                              onChange={(e) =>
                                setCustomMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 1)))
                              }
                              className="w-full min-h-[36px] px-2.5 rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#F5F1E8]/60 dark:bg-[#141C24] font-mono text-xs tabular-nums text-[#141C24] dark:text-[#F5F1E8]"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="block text-[11px] text-[#4E5A67] dark:text-[#B8C0CC]">
                              {t.incrementSec}
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={60}
                              value={customIncrement}
                              onChange={(e) =>
                                setCustomIncrement(Math.max(0, Math.min(60, Number(e.target.value) || 0)))
                              }
                              className="w-full min-h-[36px] px-2.5 rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#F5F1E8]/60 dark:bg-[#141C24] font-mono text-xs tabular-nums text-[#141C24] dark:text-[#F5F1E8]"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              startNewGame(playMode, 'custom', Math.max(10, customMinutes * 60))
                            }
                            className="min-h-[36px] px-2.5 rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap"
                          >
                            {t.applyClock}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Tactical Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#141C24]/8 dark:border-[#F5F1E8]/8">
                      {playMode === 'engine-vs-engine' ? (
                        <button
                          type="button"
                          onClick={() => setSelfPlayPaused((p) => !p)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md bg-[#141C24] dark:bg-[#F5F1E8] text-[#F5F1E8] dark:text-[#141C24] text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                        >
                          {selfPlayPaused ? (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              {t.resume}
                            </>
                          ) : (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              {t.pause}
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleHint}
                          disabled={gameOutcome.over || isThinking}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] disabled:opacity-40 transition-colors whitespace-nowrap"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-[#B8965A]" />
                          {t.hint}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={viewPly === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] disabled:opacity-40 transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t.undo}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveCurrentGame()}
                        disabled={historySans.length === 0}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] disabled:opacity-40 transition-colors whitespace-nowrap"
                      >
                        {justSaved ? (
                          <BookmarkCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                        {justSaved ? t.saved : t.saveGame}
                      </button>
                      {!gameOutcome.over && historySans.length > 0 && playMode !== 'engine-vs-engine' && (
                        <button
                          type="button"
                          onClick={() => {
                            const loser =
                              playMode === 'engine-w'
                                ? 'w'
                                : playMode === 'engine-b'
                                  ? 'b'
                                  : currentChess.turn();
                            setResignedWinner(loser === 'w' ? 'b' : 'w');
                            playChessSound('end', muted);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md text-xs font-medium text-[#C83E2B] hover:bg-[#C83E2B]/10 transition-colors whitespace-nowrap ml-auto"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          {t.resign}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Polyglot Opening Book Moves */}
                  {evalSnapshot && evalSnapshot.bookMoves.length > 0 && (
                    <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-4 space-y-2.5">
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                          {t.openingBook}
                        </h3>
                        <span className="text-[11px] font-mono text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums">
                          {evalSnapshot.bookMoves.length} {t.bookLines}
                        </span>
                      </div>
                      <div className="divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
                        {evalSnapshot.bookMoves.slice(0, 5).map((bm) => {
                          const san = uciLineToSan(currentFen, [bm.uci])[0] ?? bm.uci;
                          return (
                            <button
                              key={bm.uci}
                              type="button"
                              onClick={() => {
                                if (!boardInteractive) return;
                                commitMove(
                                  bm.uci.slice(0, 2),
                                  bm.uci.slice(2, 4),
                                  bm.uci.length > 4
                                    ? (bm.uci[4] as 'q' | 'r' | 'b' | 'n')
                                    : undefined
                                );
                              }}
                              className="w-full py-2 flex items-center justify-between text-xs hover:bg-[#B8965A]/10 px-1.5 rounded-xs transition-colors"
                            >
                              <span className="font-mono font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                                {san}
                              </span>
                              <span className="font-mono tabular-nums text-[#4E5A67] dark:text-[#B8C0CC]">
                                {bm.probability.toFixed(1)}%
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Score Sheet + ECO Opening + Archive Toggle */}
                  <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                          {t.scoreSheet}
                        </h3>
                        {activeOpening && (
                          <p className="text-[11px] font-mono text-[#B8965A] truncate">
                            {activeOpening.eco} · {activeOpening.name}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => setShowArchive((s) => !s)}
                          className="inline-flex items-center gap-1 text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{combinedArchiveGames.length}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void copyExport('fen');
                          }}
                          className="inline-flex items-center gap-1 text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]"
                        >
                          {copiedType === 'fen' ? (
                            <Check className="w-3 h-3 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          FEN
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadPgnFile(
                              buildCurrentPgn(),
                              `lingyun-${new Date().toISOString().slice(0, 10)}.pgn`
                            )
                          }
                          disabled={historySans.length === 0}
                          className="inline-flex items-center gap-1 text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] disabled:opacity-40"
                          title={t.exportPgnFile}
                        >
                          <Download className="w-3 h-3" />
                          PGN
                        </button>
                      </div>
                    </div>

                    {showArchive ? (
                      <div className="max-h-60 overflow-y-auto divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8 p-2">
                        {combinedArchiveGames.length === 0 ? (
                          <p className="py-8 px-3 text-center text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                            {t.noSavedGames}
                          </p>
                        ) : (
                          combinedArchiveGames.map((g) => (
                            <div
                              key={g.id}
                              className="py-2 px-2 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-[#141C24] dark:text-[#F5F1E8] truncate">
                                  {g.title}
                                </p>
                                <p className="text-[11px] font-mono text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums">
                                  {g.result} · {g.plies} plies
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleLoadSavedGame(g)}
                                  className="px-2.5 py-1 rounded-sm bg-[#B8965A]/15 text-[#B8965A] font-medium hover:bg-[#B8965A]/25"
                                >
                                  {t.load}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSavedGames(deleteGameRecord(g.id));
                                    if (user && firestoreGames.some((fg) => fg.id === g.id)) {
                                      void deleteGameFromFirestore(g.id).then(() =>
                                        refreshCloudState(user)
                                      );
                                    }
                                  }}
                                  className="p-1.5 text-[#4E5A67] hover:text-[#C83E2B]"
                                  aria-label={t.delete}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <div className="max-h-56 overflow-y-auto p-2">
                        {movePairs.length === 0 ? (
                          <p className="py-8 text-center text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                            {t.scoreSheetEmpty}
                          </p>
                        ) : (
                          <div className="divide-y divide-[#141C24]/6 dark:divide-[#F5F1E8]/6 font-mono text-xs tabular-nums">
                            {movePairs.map((pair) => (
                              <div
                                key={pair.num}
                                className="grid grid-cols-12 items-center py-1 px-2"
                              >
                                <span className="col-span-2 text-[#4E5A67] dark:text-[#7D8998]">
                                  {pair.num}.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setViewPly(pair.wPly)}
                                  className={`col-span-5 text-left px-2 py-1 rounded-xs transition-colors ${
                                    viewPly === pair.wPly
                                      ? 'bg-[#B8965A] text-[#141C24] font-semibold'
                                      : 'text-[#141C24] dark:text-[#F5F1E8] hover:bg-[#141C24]/6 dark:hover:bg-[#F5F1E8]/8'
                                  }`}
                                >
                                  {pair.white}
                                  {pair.wTag && (
                                    <span
                                      className={`ml-1 ${
                                        pair.wTag.includes('?') ? 'text-[#C83E2B]' : 'text-[#16A34A]'
                                      }`}
                                    >
                                      {pair.wTag}
                                    </span>
                                  )}
                                </button>
                                {pair.black ? (
                                  <button
                                    type="button"
                                    onClick={() => setViewPly(pair.bPly)}
                                    className={`col-span-5 text-left px-2 py-1 rounded-xs transition-colors ${
                                      viewPly === pair.bPly
                                        ? 'bg-[#B8965A] text-[#141C24] font-semibold'
                                        : 'text-[#141C24] dark:text-[#F5F1E8] hover:bg-[#141C24]/6 dark:hover:bg-[#F5F1E8]/8'
                                    }`}
                                  >
                                    {pair.black}
                                    {pair.bTag && (
                                      <span
                                        className={`ml-1 ${
                                          pair.bTag.includes('?')
                                            ? 'text-[#C83E2B]'
                                            : 'text-[#16A34A]'
                                        }`}
                                      >
                                        {pair.bTag}
                                      </span>
                                    )}
                                  </button>
                                ) : (
                                  <span className="col-span-5" />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* ANALYZE MODE RIGHT PANEL */
                <div className="space-y-5">
                  {/* Position Editor Panel OR Live MultiPV */}
                  {editorActive ? (
                    <PositionEditor
                      brush={editorBrush}
                      editorFen={editorFen}
                      editorError={editorError}
                      t={t}
                      onSelectBrush={setEditorBrush}
                      onSetTurn={(side) => {
                        const parts = editorFen.split(' ');
                        parts[1] = side;
                        setEditorFen(parts.join(' '));
                      }}
                      onToggleCastling={(flag) => {
                        const parts = editorFen.split(' ');
                        const cur = parts[2] === '-' ? '' : parts[2] ?? '';
                        const next = cur.includes(flag)
                          ? cur.replace(flag, '')
                          : ['K', 'Q', 'k', 'q']
                              .filter((f) => cur.includes(f) || f === flag)
                              .join('');
                        parts[2] = next || '-';
                        setEditorFen(parts.join(' '));
                      }}
                      onClearBoard={() => {
                        setEditorFen(EMPTY_BOARD_FEN);
                        setEditorError(null);
                      }}
                      onResetStart={() => {
                        setEditorFen(START_FEN);
                        setEditorError(null);
                      }}
                      onApply={handleEditorApply}
                      onCancel={() => setEditorActive(false)}
                    />
                  ) : (
                    <>
                      {/* Live MultiPV Engine Lines + Custom Analysis Depth & Time */}
                      <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3 pb-2 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setAnalysisRunning((r) => !r)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-md bg-[#141C24] dark:bg-[#F5F1E8] text-[#F5F1E8] dark:text-[#141C24] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                            >
                              {analysisRunning ? (
                                <>
                                  <StopIcon className="w-3 h-3" />
                                  {t.pause}
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3" />
                                  {t.analyzeAction}
                                </>
                              )}
                            </button>
                            <span className="font-mono text-xs text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums">
                              {pvLines[0] ? `D${pvLines[0].depth}/${analyzeDepth === 0 ? '∞' : analyzeDepth}` : ''}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 text-xs">
                            {[1, 2, 3].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => handleUpdateOptions({ multiPv: n })}
                                className={`px-2 py-1 rounded-xs font-mono tabular-nums transition-colors ${
                                  options.multiPv === n
                                    ? 'bg-[#B8965A] text-[#141C24] font-semibold'
                                    : 'text-[#4E5A67] dark:text-[#B8C0CC] hover:bg-[#141C24]/8 dark:hover:bg-[#F5F1E8]/8'
                                }`}
                              >
                                PV{n}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setEditorFen(currentFen);
                                setEditorError(null);
                                setEditorActive(true);
                              }}
                              className="ml-1 inline-flex items-center gap-1 px-2 py-1 rounded-xs border border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              {t.boardEditor}
                            </button>
                          </div>
                        </div>

                        {/* Custom Analysis Depth & Time Sliders */}
                        <div className="grid grid-cols-2 gap-3 pb-1 text-xs">
                          <label className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                                {t.searchDepth}
                              </span>
                              <span className="font-mono tabular-nums">
                                {analyzeDepth === 0 ? '∞' : `D${analyzeDepth}`}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={12}
                              step={1}
                              value={analyzeDepth}
                              onChange={(e) => setAnalyzeDepth(Number(e.target.value))}
                              className="w-full accent-[#B8965A]"
                            />
                          </label>
                          <label className="space-y-1">
                            <div className="flex justify-between">
                              <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                                {t.moveTime}
                              </span>
                              <span className="font-mono tabular-nums">
                                {analyzeMovetimeMs === 0 ? '∞' : formatMs(analyzeMovetimeMs)}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={20000}
                              step={200}
                              value={analyzeMovetimeMs}
                              onChange={(e) => setAnalyzeMovetimeMs(Number(e.target.value))}
                              className="w-full accent-[#B8965A]"
                            />
                          </label>
                        </div>

                        <div className="pb-24 pb-safe divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
                          {pvLines.length === 0 ? (
                            <p className="py-4 text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                              {analysisRunning ? t.computingLines : t.analysisPaused}
                            </p>
                          ) : (
                            pvLines.map((line) => {
                              const sanMoves = uciLineToSan(currentFen, line.movesUci);
                              return (
                                <div
                                  key={line.multipv}
                                  className="py-2 flex items-baseline gap-3 text-xs"
                                >
                                  <span className="w-12 shrink-0 font-mono font-semibold tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                                    {formatScoreCp(line.scoreCp, line.mateIn)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const first = line.movesUci[0];
                                      if (first && first.length >= 4) {
                                        commitMove(
                                          first.slice(0, 2),
                                          first.slice(2, 4),
                                          first.length > 4
                                            ? (first[4] as 'q' | 'r' | 'b' | 'n')
                                            : undefined
                                        );
                                      }
                                    }}
                                    className="flex-1 text-left font-mono text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] truncate transition-colors"
                                  >
                                    {sanMoves.join(' ')}
                                  </button>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                      {/* Evaluation Curve */}
                      <EvalGraph
                        evals={evalHistory}
                        currentPly={viewPly}
                        onSelectPly={(ply) => setViewPly(ply)}
                      />

                      {/* LY-Net v1 Triple-Head & 32-Dim Threat Inspector */}
                      <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-4">
                        <ThreatInspector snapshot={evalSnapshot} t={t} />
                      </div>

                      {/* Curated Test Positions & Tactics Suite */}
                      <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-4 space-y-2.5">
                        <h3 className="text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                          {t.testPositions}
                        </h3>
                        <div className="divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
                          {CURATED_POSITIONS.map((pos) => (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() => loadPositionFen(pos.fen)}
                              className="w-full py-2 flex items-baseline justify-between gap-2 text-left text-xs hover:bg-[#B8965A]/10 px-1.5 rounded-xs transition-colors"
                            >
                              <span className="font-medium text-[#141C24] dark:text-[#F5F1E8] truncate">
                                {pos.title}
                              </span>
                              <span className="text-[11px] text-[#4E5A67] dark:text-[#B8C0CC] shrink-0">
                                {pos.category}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Load Custom FEN or PGN */}
                      <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-4 space-y-2.5">
                        <h3 className="text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                          {t.loadFenPgn}
                        </h3>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={importText}
                            onChange={(e) => setImportText(e.target.value)}
                            placeholder={t.fenPgnPlaceholder}
                            className="flex-1 min-h-[40px] px-3 rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#F5F1E8]/60 dark:bg-[#141C24] font-mono text-xs text-[#141C24] dark:text-[#F5F1E8] focus:outline-none focus:border-[#B8965A]"
                          />
                          <button
                            type="button"
                            onClick={handleImportPosition}
                            className="px-4 min-h-[40px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap shrink-0"
                          >
                            {t.load}
                          </button>
                        </div>
                        {importError && <p className="text-xs text-[#C83E2B]">{importError}</p>}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'model' && (
          <ModelStudio
            modelMeta={modelMeta}
            modelError={modelError}
            bookEntries={bookEntries}
            cachedModels={cachedModels}
            activeModelId={activeModelId}
            uciLog={uciLog}
            t={t}
            onLoadModelFile={handleLoadModelFile}
            onActivateCachedModel={(id) => void handleActivateCachedModel(id)}
            onDeleteCachedModel={(id) => void handleDeleteCachedModel(id)}
            onSelectBuiltInPesto={() => void handleSelectBuiltInPesto()}
            onSendUci={handleSendUci}
            onClearUciLog={() => setUciLog([])}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            initialSection={settingsSection}
            lang={lang}
            t={t}
            isDark={isDark}
            boardTheme={boardTheme}
            muted={muted}
            showCoords={showCoords}
            showEvalBar={showEvalBar}
            autoQueen={autoQueen}
            showLegalHints={showLegalHints}
            customDepth={customDepth}
            customMovetimeMs={customMovetimeMs}
            analyzeDepth={analyzeDepth}
            analyzeMovetimeMs={analyzeMovetimeMs}
            options={options}
            user={user}
            firestoreGames={firestoreGames}
            parquetBatches={parquetBatches}
            hfRepo={serverHfRepo}
            parquetThreshold={parquetThreshold}
            compilingParquet={compilingParquet}
            parquetFeedback={parquetFeedback}
            onChangeLang={setLang}
            onToggleDark={setIsDark}
            onChangeBoardTheme={setBoardTheme}
            onToggleMuted={() => setMuted((m) => !m)}
            onToggleCoords={() => setShowCoords((v) => !v)}
            onToggleEvalBar={() => setShowEvalBar((v) => !v)}
            onToggleAutoQueen={() => setAutoQueen((v) => !v)}
            onToggleLegalHints={() => setShowLegalHints((v) => !v)}
            onChangePlayDepth={setCustomDepth}
            onChangePlayMovetime={setCustomMovetimeMs}
            onChangeAnalyzeDepth={setAnalyzeDepth}
            onChangeAnalyzeMovetime={setAnalyzeMovetimeMs}
            onUpdateOptions={handleUpdateOptions}
            onSignInGoogle={() => void handleSignInGoogle()}
            onSignOut={() => void handleSignOut()}
            onChangeParquetThreshold={handleChangeParquetThreshold}
            onCompileAndUploadNow={() => void handleCompileAndUploadNow()}
            onOpenLegalPage={() => {
              setSupportSubTab('legal');
              setActiveTab('support');
            }}
          />
        )}

        {activeTab === 'support' && (
          <SupportHub
            initialSubTab={supportSubTab}
            lang={lang}
            t={t}
            modelMeta={modelMeta}
            hfRepo={serverHfRepo}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (< md) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7]/95 dark:bg-[#141C24]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-15">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'analyze') setEditorActive(false);
                  setActiveTab(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors ${
                  active ? 'text-[#B8965A]' : 'text-[#4E5A67] dark:text-[#B8C0CC]'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
