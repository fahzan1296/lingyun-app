// Dedicated Web Worker for Lingyun Local Chess Engine
// Runs 100% locally in-browser (zero cloud calls) on Android, Windows, and Linux.
// Features: Iterative Deepening, Killer Moves, History Heuristic, LMR, Quiescence,
// Transposition Table, MultiPV, Skill Calibration, Polyglot Perfect2023.bin, LY-Net v1 (.ly1), and UCI host.

import { Chess, type Move } from 'chess.js';
import {
  evaluateLy1,
  kingBucketHm,
  kingBucketStd,
  parseLy1Buffer,
  type LoadedLy1Model,
} from './ly1';
import { PolyglotBook } from './polyglot';
import {
  cpToWdl,
  evaluatePesto,
  extractThreatVector,
  parseFenToFastBoard,
} from './psqt';
import type {
  EngineOptions,
  EvalSnapshot,
  PvLine,
  WorkerCommand,
  WorkerEvent,
} from './types';

const MATE_SCORE = 29000;
const INF_SCORE = 30000;
const MAX_PLY = 32;

interface TTEntry {
  depth: number;
  score: number;
  flag: 0 | 1 | 2; // 0=exact, 1=lower, 2=upper
  bestUci: string;
}

let model: LoadedLy1Model | null = null;
const book = new PolyglotBook();
const tt = new Map<string, TTEntry>();

// Search heuristics: 2 killers per ply + 64x64 history table
const killers: [string, string][] = Array.from({ length: MAX_PLY }, () => ['', '']);
const historyTable = new Int32Array(64 * 64);

let options: EngineOptions = {
  hashMb: 16,
  multiPv: 1,
  showWdl: true,
  contempt: 0,
  moveOverhead: 20,
  useBook: true,
  skillLevel: 20,
  bookMaxPlies: 16,
};

let stopRequested = false;
let nodes = 0;
let searchStartMs = 0;
let deadlineMs = 0;

function emit(event: WorkerEvent): void {
  self.postMessage(event);
}

function moveToUci(m: Move): string {
  return `${m.from}${m.to}${m.promotion ?? ''}`;
}

function sqIndex(sq: string): number {
  const f = sq.charCodeAt(0) - 97;
  const r = sq.charCodeAt(1) - 49;
  return (r << 3) | f;
}

const PIECE_VAL: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 10000,
};

function scoreMoveOrder(m: Move, ttBest: string, ply: number): number {
  const uci = moveToUci(m);
  if (uci === ttBest) return 2_000_000;
  let s = 0;
  if (m.captured) {
    s += 100_000 + (PIECE_VAL[m.captured] ?? 100) * 10 - (PIECE_VAL[m.piece] ?? 100);
  }
  if (m.promotion) {
    s += 90_000 + (PIECE_VAL[m.promotion] ?? 800);
  }
  if (!m.captured && ply < MAX_PLY) {
    if (killers[ply][0] === uci) s += 80_000;
    else if (killers[ply][1] === uci) s += 70_000;
    else {
      const hIdx = (sqIndex(m.from) << 6) | sqIndex(m.to);
      s += Math.min(50_000, historyTable[hIdx]);
    }
  }
  if (m.san.includes('+')) s += 4_000;
  return s;
}

function clearHeuristics(): void {
  for (let i = 0; i < MAX_PLY; i++) {
    killers[i][0] = '';
    killers[i][1] = '';
  }
  // Age history scores rather than full zeroing so iterative deepening keeps ordering
  for (let i = 0; i < historyTable.length; i++) {
    historyTable[i] >>= 2;
  }
}

function staticEvalSideToMove(chess: Chess): number {
  const board = parseFenToFastBoard(chess.fen());
  if (model) {
    return evaluateLy1(model, board, false).evalCp;
  }
  return evaluatePesto(board);
}

function computeSnapshot(fen: string): EvalSnapshot {
  const board = parseFenToFastBoard(fen);
  const threat = extractThreatVector(board);
  const bookMoves = book.probe(fen);
  const ob = Math.min(7, Math.floor(Math.max(0, board.pieceCount - 2) / 4));

  if (model) {
    const out = evaluateLy1(model, board, true);
    const whiteEvalCp = board.turn === 0 ? out.evalCp : -out.evalCp;
    const ringSum =
      threat.raw[0] + threat.raw[1] + threat.raw[2] + threat.raw[3] +
      threat.raw[4] + threat.raw[5] + threat.raw[6] + threat.raw[7];
    const sharpness =
      out.backend === 'ly-net-hm16'
        ? Math.min(128, ringSum * 9 + threat.raw[30] * 4)
        : out.sharpness;
    const uncertainty =
      out.backend === 'ly-net-hm16'
        ? Math.min(
            128,
            Math.round(threat.raw[30] * 5 + Math.max(threat.dangerSelf, threat.dangerEnemy) * 6)
          )
        : out.uncertainty;

    return {
      evalCp: out.evalCp,
      whiteEvalCp,
      sharpness,
      uncertainty,
      dangerDamp: threat.dangerDamp,
      earlyExit: out.earlyExit,
      backend: out.backend,
      wdl: cpToWdl(whiteEvalCp, board.pieceCount),
      threat,
      kingBucketUs: out.kingBucketUs,
      kingBucketThem: out.kingBucketThem,
      outputBucket: out.outputBucket,
      bookMoves,
    };
  }

  const evalCp = evaluatePesto(board);
  const whiteEvalCp = board.turn === 0 ? evalCp : -evalCp;
  const us = board.turn;
  const them: 0 | 1 = us === 0 ? 1 : 0;
  const kbUs = kingBucketStd(board.kingSq[us] >= 0 ? board.kingSq[us] : 4).kb;
  const kbThem = kingBucketStd(board.kingSq[them] >= 0 ? board.kingSq[them] : 60).kb;
  const ringPressure =
    threat.raw[0] + threat.raw[1] + threat.raw[2] + threat.raw[3] +
    threat.raw[4] + threat.raw[5] + threat.raw[6] + threat.raw[7];
  const sharpness = Math.min(128, ringPressure * 8 + threat.raw[30] * 4);
  const uncertainty = Math.min(
    128,
    Math.round(threat.raw[30] * 5 + Math.max(threat.dangerSelf, threat.dangerEnemy) * 5)
  );

  return {
    evalCp,
    whiteEvalCp,
    sharpness,
    uncertainty,
    dangerDamp: threat.dangerDamp,
    earlyExit: true,
    backend: 'pesto-psqt',
    wdl: cpToWdl(whiteEvalCp, board.pieceCount),
    threat,
    kingBucketUs: kbUs,
    kingBucketThem: kbThem,
    outputBucket: ob,
    bookMoves,
  };
}

function shouldStop(): boolean {
  if (stopRequested) return true;
  if ((nodes & 255) === 0 && deadlineMs > 0 && performance.now() >= deadlineMs) {
    stopRequested = true;
    return true;
  }
  return false;
}

function quiesce(chess: Chess, alpha: number, beta: number, qDepth: number): number {
  nodes++;
  if (shouldStop()) return alpha;

  const standPat = staticEvalSideToMove(chess);
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;
  if (qDepth <= 0) return alpha;

  const captures = chess
    .moves({ verbose: true })
    .filter((m) => Boolean(m.captured) || Boolean(m.promotion));

  captures.sort((a, b) => scoreMoveOrder(b, '', MAX_PLY) - scoreMoveOrder(a, '', MAX_PLY));

  for (const m of captures) {
    // Delta pruning for hopeless captures
    const gain = (m.captured ? PIECE_VAL[m.captured] ?? 100 : 0) + (m.promotion ? 800 : 0);
    if (standPat + gain + 180 < alpha) continue;

    chess.move(m);
    const score = -quiesce(chess, -beta, -alpha, qDepth - 1);
    chess.undo();
    if (stopRequested) return alpha;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  pvOut: string[]
): number {
  nodes++;
  if (shouldStop()) return 0;

  if (ply > 0 && (chess.isDraw() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial())) {
    return -options.contempt;
  }

  const inCheck = chess.inCheck();
  const effectiveDepth = inCheck && depth === 0 && ply < MAX_PLY - 4 ? 1 : depth;

  const key = chess.fen().split(' ').slice(0, 4).join(' ');
  const cached = tt.get(key);
  if (cached && cached.depth >= effectiveDepth && ply > 0) {
    if (cached.flag === 0) return cached.score;
    if (cached.flag === 1 && cached.score >= beta) return cached.score;
    if (cached.flag === 2 && cached.score <= alpha) return cached.score;
  }

  if (effectiveDepth <= 0) {
    return quiesce(chess, alpha, beta, 4);
  }

  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    if (inCheck) return -MATE_SCORE + ply;
    return -options.contempt;
  }

  const ttBest = cached?.bestUci ?? '';
  moves.sort((a, b) => scoreMoveOrder(b, ttBest, ply) - scoreMoveOrder(a, ttBest, ply));

  const origAlpha = alpha;
  let bestScore = -INF_SCORE;
  let bestUci = moveToUci(moves[0]);
  let bestChildPv: string[] = [];

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const uci = moveToUci(m);
    const isQuiet = !m.captured && !m.promotion && !m.san.includes('+');

    chess.move(m);
    const childPv: string[] = [];
    let score: number;

    // Late Move Reductions (LMR) on quiet late moves
    if (effectiveDepth >= 3 && i >= 4 && isQuiet && !inCheck) {
      const reducedDepth = Math.max(1, effectiveDepth - 2);
      score = -negamax(chess, reducedDepth, -alpha - 1, -alpha, ply + 1, childPv);
      if (!stopRequested && score > alpha) {
        score = -negamax(chess, effectiveDepth - 1, -beta, -alpha, ply + 1, childPv);
      }
    } else if (i > 0) {
      // Principal Variation Search (zero-window probe then re-search on fail-high)
      score = -negamax(chess, effectiveDepth - 1, -alpha - 1, -alpha, ply + 1, childPv);
      if (!stopRequested && score > alpha && score < beta) {
        score = -negamax(chess, effectiveDepth - 1, -beta, -alpha, ply + 1, childPv);
      }
    } else {
      score = -negamax(chess, effectiveDepth - 1, -beta, -alpha, ply + 1, childPv);
    }

    chess.undo();
    if (stopRequested) return 0;

    if (score > bestScore) {
      bestScore = score;
      bestUci = uci;
      bestChildPv = childPv;
    }
    if (score > alpha) {
      alpha = score;
    }
    if (alpha >= beta) {
      if (isQuiet && ply < MAX_PLY) {
        if (killers[ply][0] !== uci) {
          killers[ply][1] = killers[ply][0];
          killers[ply][0] = uci;
        }
        const hIdx = (sqIndex(m.from) << 6) | sqIndex(m.to);
        historyTable[hIdx] = Math.min(45_000, historyTable[hIdx] + effectiveDepth * effectiveDepth * 16);
      }
      break;
    }
  }

  const maxEntries = Math.max(4000, options.hashMb * 2500);
  if (tt.size > maxEntries) {
    tt.clear();
  }
  const flag: 0 | 1 | 2 =
    bestScore <= origAlpha ? 2 : bestScore >= beta ? 1 : 0;
  tt.set(key, { depth: effectiveDepth, score: bestScore, flag, bestUci });

  pvOut.length = 0;
  pvOut.push(bestUci, ...bestChildPv);
  return bestScore;
}

function pickSkillMove(
  scored: { uci: string; score: number }[],
  skillLevel: number
): string {
  if (scored.length === 0) return '';
  if (skillLevel >= 20 || scored.length === 1) return scored[0].uci;

  // Lower skill introduces calibrated softmax temperature over top candidate moves
  const topN = Math.min(scored.length, skillLevel <= 6 ? 6 : skillLevel <= 13 ? 4 : 3);
  const candidates = scored.slice(0, topN);
  const best = candidates[0].score;
  const temp = Math.max(18, (20 - skillLevel) * 24);

  const weights = candidates.map((c) => Math.exp((c.score - best) / temp));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i].uci;
  }
  return candidates[0].uci;
}

function runSearch(
  requestId: number,
  fen: string,
  maxDepth: number,
  movetimeMs: number,
  multiPvCount: number,
  useBookFlag: boolean,
  plyNumber: number,
  skillOverride?: number
): void {
  stopRequested = false;
  nodes = 0;
  clearHeuristics();
  searchStartMs = performance.now();

  const skill = Math.max(1, Math.min(20, skillOverride ?? options.skillLevel));
  // If both maxDepth === 0 and movetimeMs === 0, enforce a safe 3000ms default cap
  const safeMovetime = maxDepth === 0 && movetimeMs === 0 ? 3000 : movetimeMs;
  const effectiveTime =
    safeMovetime > 0 ? Math.max(80, safeMovetime - options.moveOverhead) : 0;
  deadlineMs = effectiveTime > 0 ? searchStartMs + effectiveTime : 0;

  const chess = new Chess(fen);
  const rootTurnWhite = chess.turn() === 'w';
  const pieceCount = parseFenToFastBoard(fen).pieceCount;

  // Probe Polyglot opening book if enabled and within bookMaxPlies
  const withinBookLimit = options.bookMaxPlies > 0 && plyNumber < options.bookMaxPlies;
  if (useBookFlag && options.useBook && withinBookLimit && multiPvCount === 1 && book.size > 0) {
    const bookMove = book.pickWeightedMove(fen);
    if (bookMove) {
      const legal = chess.moves({ verbose: true }).find((m) => moveToUci(m) === bookMove);
      if (legal) {
        const snap = computeSnapshot(fen);
        const line: PvLine = {
          multipv: 1,
          depth: 0,
          scoreCp: snap.whiteEvalCp,
          mateIn: null,
          nodes: 1,
          nps: 0,
          timeMs: Math.max(1, Math.round(performance.now() - searchStartMs)),
          movesUci: [bookMove],
          wdl: snap.wdl,
        };
        emit({
          type: 'search_done',
          requestId,
          bestMove: bookMove,
          fromBook: true,
          lines: [line],
        });
        return;
      }
    }
  }

  const rootMoves = chess.moves({ verbose: true });
  if (rootMoves.length === 0) {
    emit({
      type: 'search_done',
      requestId,
      bestMove: null,
      fromBook: false,
      lines: [],
    });
    return;
  }

  const numPv = Math.max(1, Math.min(multiPvCount, rootMoves.length));
  let latestLines: PvLine[] = [];
  let bestMoveOverall = moveToUci(rootMoves[0]);
  let lastScoredMoves: { uci: string; score: number; pv: string[] }[] = [];
  const rootScores = new Map<string, number>();

  // If maxDepth === 0 (time-capped), iterate up to depth 16 until deadline expires
  const targetDepth = maxDepth === 0 ? 16 : Math.max(1, Math.min(maxDepth, 12));

  for (let d = 1; d <= targetDepth; d++) {
    const scoredMoves: { uci: string; score: number; pv: string[] }[] = [];

    const ordered = [...rootMoves].sort((a, b) => {
      const sa = rootScores.get(moveToUci(a)) ?? scoreMoveOrder(a, bestMoveOverall, 0);
      const sb = rootScores.get(moveToUci(b)) ?? scoreMoveOrder(b, bestMoveOverall, 0);
      return sb - sa;
    });

    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      const uci = moveToUci(m);
      chess.move(m);
      const childPv: string[] = [];
      const score = -negamax(chess, d - 1, -INF_SCORE, INF_SCORE, 1, childPv);
      chess.undo();

      if (stopRequested) break;

      rootScores.set(uci, score);
      scoredMoves.push({ uci, score, pv: [uci, ...childPv] });
    }

    if (stopRequested && scoredMoves.length === 0) break;

    scoredMoves.sort((a, b) => b.score - a.score);
    if (scoredMoves.length > 0) {
      lastScoredMoves = scoredMoves;
      bestMoveOverall = scoredMoves[0].uci;
    }

    const elapsedMs = Math.max(1, Math.round(performance.now() - searchStartMs));
    const nps = Math.round((nodes * 1000) / elapsedMs);

    latestLines = scoredMoves.slice(0, numPv).map((entry, idx) => {
      const whiteScore = rootTurnWhite ? entry.score : -entry.score;
      let mateIn: number | null = null;
      if (Math.abs(whiteScore) > MATE_SCORE - 200) {
        const plies = MATE_SCORE - Math.abs(whiteScore);
        const movesToMate = Math.max(1, Math.ceil(plies / 2));
        mateIn = whiteScore > 0 ? movesToMate : -movesToMate;
      }
      return {
        multipv: idx + 1,
        depth: d,
        scoreCp: whiteScore,
        mateIn,
        nodes,
        nps,
        timeMs: elapsedMs,
        movesUci: entry.pv,
        wdl: cpToWdl(whiteScore, pieceCount),
      };
    });

    emit({ type: 'search_info', requestId, lines: latestLines });

    if (stopRequested) break;
    if (latestLines[0]?.mateIn !== null && Math.abs(latestLines[0].mateIn) <= 2) {
      break;
    }
  }

  const chosenMove =
    multiPvCount === 1 && skill < 20 && lastScoredMoves.length > 1
      ? pickSkillMove(lastScoredMoves, skill)
      : bestMoveOverall;

  emit({
    type: 'search_done',
    requestId,
    bestMove: chosenMove,
    fromBook: false,
    lines: latestLines,
  });
}

function handleUciCommand(raw: string, currentFen: string): void {
  const cmd = raw.trim();
  if (!cmd) return;
  const tokens = cmd.split(/\s+/);
  const head = tokens[0].toLowerCase();

  if (head === 'uci') {
    emit({
      type: 'uci_output',
      lines: [
        'id name Lingyun 1.0.0 (LY-Net v1 Local Worker)',
        'id author Fahzan Dewantara',
        `option name Hash type spin default ${options.hashMb} min 1 max 256`,
        `option name MultiPV type spin default ${options.multiPv} min 1 max 4`,
        `option name UCI_ShowWDL type check default ${options.showWdl}`,
        `option name Contempt type spin default ${options.contempt} min -100 max 100`,
        `option name MoveOverhead type spin default ${options.moveOverhead} min 0 max 1000`,
        `option name SkillLevel type spin default ${options.skillLevel} min 1 max 20`,
        `option name BookMaxPlies type spin default ${options.bookMaxPlies} min 0 max 30`,
        `option name BookFile type string default "books/Perfect2023.bin (${book.size} entries)"`,
        `option name ModelFile type string default "${model ? model.metadata.fileName : 'none (PeSTO PSQT fallback)'}"`,
        'uciok',
      ],
    });
    return;
  }

  if (head === 'isready') {
    emit({ type: 'uci_output', lines: ['readyok'] });
    return;
  }

  if (head === 'ucinewgame') {
    tt.clear();
    historyTable.fill(0);
    emit({ type: 'uci_output', lines: ['info string transposition table & history cleared'] });
    return;
  }

  if (head === 'd') {
    const chess = new Chess(currentFen);
    emit({
      type: 'uci_output',
      lines: [...chess.ascii().split('\n'), `Fen: ${chess.fen()}`],
    });
    return;
  }

  if (head === 'eval') {
    const snap = computeSnapshot(currentFen);
    const sign = snap.evalCp >= 0 ? '+' : '';
    const [w, d, l] = snap.wdl;
    emit({
      type: 'uci_output',
      lines: [
        `info string backend ${snap.backend} kb_us ${snap.kingBucketUs} kb_them ${snap.kingBucketThem} ob ${snap.outputBucket}`,
        `info string eval ${sign}${snap.evalCp} cp (side to move) | white ${snap.whiteEvalCp >= 0 ? '+' : ''}${snap.whiteEvalCp} cp`,
        `info string sharpness ${snap.sharpness}/128 uncertainty ${snap.uncertainty}/128 danger_damp ${(snap.dangerDamp / 1000).toFixed(3)}`,
        `info string wdl ${w} ${d} ${l}`,
      ],
    });
    return;
  }

  if (head === 'bench') {
    const depth = Math.max(1, Math.min(5, Number(tokens[1]) || 3));
    const benchFens = [
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
      'r2q1rk1/ppp2ppp/2np1n2/2b1p1B1/2B1P1b1/2NP1N2/PPP2PPP/R2Q1RK1 w - - 6 8',
    ];
    let totalNodes = 0;
    const t0 = performance.now();
    for (const bf of benchFens) {
      nodes = 0;
      stopRequested = false;
      deadlineMs = 0;
      clearHeuristics();
      const c = new Chess(bf);
      const pv: string[] = [];
      negamax(c, depth, -INF_SCORE, INF_SCORE, 0, pv);
      totalNodes += nodes;
    }
    const ms = Math.max(1, Math.round(performance.now() - t0));
    const nps = Math.round((totalNodes * 1000) / ms);
    emit({
      type: 'uci_output',
      lines: [
        `info string bench ${benchFens.length} positions depth ${depth} (${model ? model.metadata.variantLabel : 'PeSTO PSQT'})`,
        `${totalNodes} nodes ${nps} nps (${ms} ms)`,
      ],
    });
    return;
  }

  if (head === 'go') {
    const depthIdx = tokens.indexOf('depth');
    const mtIdx = tokens.indexOf('movetime');
    const depth = depthIdx >= 0 ? Math.max(1, Math.min(10, Number(tokens[depthIdx + 1]) || 4)) : 4;
    const mt = mtIdx >= 0 ? Math.max(100, Number(tokens[mtIdx + 1]) || 2500) : 2500;

    stopRequested = false;
    nodes = 0;
    clearHeuristics();
    searchStartMs = performance.now();
    deadlineMs = searchStartMs + mt;

    const chess = new Chess(currentFen);
    const pv: string[] = [];
    const score = negamax(chess, depth, -INF_SCORE, INF_SCORE, 0, pv);
    const elapsed = Math.max(1, Math.round(performance.now() - searchStartMs));
    const nps = Math.round((nodes * 1000) / elapsed);
    const wdl = cpToWdl(chess.turn() === 'w' ? score : -score, parseFenToFastBoard(currentFen).pieceCount);

    emit({
      type: 'uci_output',
      lines: [
        `info depth ${depth} score cp ${score} wdl ${wdl[0]} ${wdl[1]} ${wdl[2]} nodes ${nodes} nps ${nps} time ${elapsed} pv ${pv.join(' ')}`,
        `bestmove ${pv[0] ?? '(none)'}`,
      ],
    });
    return;
  }

  if (head === 'setoption') {
    const nameIdx = tokens.findIndex((t) => t.toLowerCase() === 'name');
    const valIdx = tokens.findIndex((t) => t.toLowerCase() === 'value');
    if (nameIdx >= 0 && valIdx > nameIdx) {
      const optName = tokens.slice(nameIdx + 1, valIdx).join(' ');
      const optVal = tokens.slice(valIdx + 1).join(' ');
      const lower = optName.toLowerCase();
      if (lower === 'hash') options.hashMb = Math.max(1, Math.min(256, Number(optVal) || 16));
      else if (lower === 'multipv') options.multiPv = Math.max(1, Math.min(4, Number(optVal) || 1));
      else if (lower === 'uci_showwdl') options.showWdl = optVal.toLowerCase() === 'true';
      else if (lower === 'contempt') options.contempt = Math.max(-100, Math.min(100, Number(optVal) || 0));
      else if (lower === 'moveoverhead') options.moveOverhead = Math.max(0, Math.min(1000, Number(optVal) || 0));
      else if (lower === 'skilllevel') options.skillLevel = Math.max(1, Math.min(20, Number(optVal) || 20));
      else if (lower === 'bookmaxplies') options.bookMaxPlies = Math.max(0, Math.min(30, Number(optVal) || 16));
      else {
        emit({ type: 'uci_output', lines: [`info string unknown option: ${optName}`] });
        return;
      }
      emit({ type: 'uci_output', lines: [`info string set ${optName} = ${optVal}`] });
      return;
    }
  }

  emit({
    type: 'uci_output',
    lines: [
      `info string unknown command: ${cmd} (supported: uci, isready, ucinewgame, d, eval, go, bench, setoption)`,
    ],
  });
}

self.onmessage = (ev: MessageEvent<WorkerCommand>) => {
  const msg = ev.data;
  switch (msg.type) {
    case 'init': {
      if (msg.bookBuffer) {
        book.load(msg.bookBuffer);
      }
      emit({ type: 'ready', bookEntries: book.size });
      break;
    }
    case 'load_model': {
      try {
        model = parseLy1Buffer(msg.buffer, msg.fileName);
        tt.clear();
        emit({ type: 'model_loaded', metadata: model.metadata });
      } catch (err) {
        emit({
          type: 'model_error',
          error: err instanceof Error ? err.message : 'Failed to parse .ly1 model',
        });
      }
      break;
    }
    case 'unload_model': {
      model = null;
      tt.clear();
      emit({ type: 'model_unloaded' });
      break;
    }
    case 'set_options': {
      options = { ...options, ...msg.options };
      break;
    }
    case 'evaluate': {
      const snapshot = computeSnapshot(msg.fen);
      emit({ type: 'eval_result', fen: msg.fen, snapshot });
      break;
    }
    case 'search': {
      runSearch(
        msg.requestId,
        msg.fen,
        msg.depth,
        msg.movetimeMs,
        msg.multiPv,
        msg.useBook,
        msg.plyNumber ?? 0,
        msg.skillLevel
      );
      break;
    }
    case 'stop': {
      stopRequested = true;
      break;
    }
    case 'uci_command': {
      handleUciCommand(msg.command, msg.currentFen);
      break;
    }
  }
};

export { kingBucketHm };
