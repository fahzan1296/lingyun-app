// Exact Lingyun Tapered PeSTO PSQT + 32-Dimension Threat Signal Vector Extractor
// Ported faithfully from lingyun/src/core/eval/psqt.rs and lingyun/src/nn/threat/{extract,king}.rs

import type { ThreatBreakdown, ThreatGroupMetric } from './types';

export const PIECE_PAWN = 0;
export const PIECE_KNIGHT = 1;
export const PIECE_BISHOP = 2;
export const PIECE_ROOK = 3;
export const PIECE_QUEEN = 4;
export const PIECE_KING = 5;

const PHASE_INC = [0, 1, 1, 2, 4, 0] as const;
const MAX_PHASE = 24;

export const MG_VALUE = [82, 337, 365, 477, 1025, 0] as const;
export const EG_VALUE = [94, 281, 297, 512, 936, 0] as const;

const BISHOP_PAIR_MG = 30;
const BISHOP_PAIR_EG = 45;

// Visual PeSTO tables (a8=0 .. h1=63)
export const MG_TABLE: readonly (readonly number[])[] = [
  // Pawn MG
  [
    0, 0, 0, 0, 0, 0, 0, 0,
    98, 134, 61, 95, 68, 126, 34, -11,
    -6, 7, 26, 31, 65, 56, 25, -20,
    -14, 13, 6, 21, 23, 12, 17, -23,
    -27, -2, -5, 12, 17, 6, 10, -25,
    -26, -4, -4, -10, 3, 3, 33, -12,
    -35, -1, -20, -23, -15, 24, 38, -22,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  // Knight MG
  [
    -167, -89, -34, -49, 61, -97, -15, -107,
    -73, -41, 72, 36, 23, 62, 7, -17,
    -47, 60, 37, 65, 84, 129, 73, 44,
    -9, 17, 19, 53, 37, 69, 18, 22,
    -13, 4, 16, 13, 28, 19, 21, -8,
    -23, -9, 12, 10, 19, 17, 25, -16,
    -29, -53, -12, -3, -1, 18, -14, -19,
    -105, -21, -58, -33, -17, -28, -19, -23,
  ],
  // Bishop MG
  [
    -29, 4, -82, -37, -25, -42, 7, -8,
    -26, 16, -18, -13, 30, 59, 18, -47,
    -16, 37, 43, 40, 35, 50, 37, -2,
    -4, 5, 19, 50, 37, 37, 7, -2,
    -6, 13, 13, 26, 34, 12, 10, 4,
    0, 15, 15, 15, 14, 27, 18, 10,
    4, 15, 16, 0, 7, 21, 33, 1,
    -33, -3, -14, -21, -13, -12, -39, -21,
  ],
  // Rook MG
  [
    32, 42, 32, 51, 63, 9, 31, 43,
    27, 32, 58, 62, 80, 67, 26, 44,
    -5, 19, 26, 36, 17, 45, 61, 16,
    -24, -11, 7, 26, 24, 35, -8, -20,
    -36, -26, -12, -1, 9, -7, 6, -23,
    -45, -25, -16, -17, 3, 0, -5, -33,
    -44, -16, -20, -9, -1, 11, -6, -71,
    -19, -13, 1, 17, 16, 7, -37, -26,
  ],
  // Queen MG
  [
    -28, 0, 29, 12, 59, 44, 43, 45,
    -24, -39, -5, 1, -16, 57, 28, 54,
    -13, -17, 7, 8, 29, 56, 47, 57,
    -27, -27, -16, -16, -1, 17, -2, 1,
    -9, -26, -9, -10, -2, -4, 3, -3,
    -14, 2, -11, -2, -5, 2, 14, 5,
    -35, -8, 11, 2, 8, 15, -3, 1,
    -1, -18, -9, 10, -15, -25, -31, -50,
  ],
  // King MG
  [
    -65, 23, 16, -15, -56, -34, 2, 13,
    29, -1, -20, -7, -8, -4, -38, -29,
    -9, 24, 2, -16, -20, 6, 22, -22,
    -17, -20, -12, -27, -30, -25, -14, -36,
    -49, -1, -27, -39, -46, -44, -33, -51,
    -14, -14, -22, -46, -44, -30, -15, -27,
    1, 7, -8, -64, -43, -16, 9, 8,
    -15, 36, 12, -54, 8, -28, 24, 14,
  ],
];

export const EG_TABLE: readonly (readonly number[])[] = [
  // Pawn EG
  [
    0, 0, 0, 0, 0, 0, 0, 0,
    178, 173, 158, 134, 147, 132, 165, 187,
    94, 100, 85, 67, 56, 53, 82, 84,
    32, 24, 13, 5, -2, 4, 17, 17,
    13, 9, -3, -7, -7, -8, 3, -1,
    4, 7, -6, 1, 0, -5, -1, -8,
    13, 8, 8, 10, 13, 0, 2, -7,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  // Knight EG
  [
    -58, -38, -13, -28, -31, -27, -63, -99,
    -25, -8, -25, -2, -9, -25, -24, -52,
    -24, -20, 10, 9, -1, -9, -19, -41,
    -17, 3, 22, 22, 22, 11, 8, -18,
    -18, -6, 16, 25, 16, 17, 4, -18,
    -23, -3, -1, 15, 10, -3, -20, -22,
    -42, -20, -10, -5, -2, -20, -23, -44,
    -29, -51, -23, -15, -22, -18, -50, -64,
  ],
  // Bishop EG
  [
    -14, -21, -11, -8, -7, -9, -17, -24,
    -8, -4, 7, -12, -3, -13, -4, -14,
    2, -8, 0, -1, -2, 6, 0, 4,
    -3, 9, 12, 9, 14, 10, 3, 2,
    -6, 3, 13, 19, 7, 10, -3, -9,
    -12, -3, 8, 10, 13, 3, -7, -15,
    -14, -18, -7, -1, 4, -9, -15, -27,
    -23, -9, -23, -5, -9, -16, -5, -17,
  ],
  // Rook EG
  [
    13, 10, 18, 15, 12, 12, 8, 5,
    11, 13, 13, 11, -3, 3, 8, 3,
    7, 7, 7, 5, 4, -3, -5, -3,
    4, 3, 13, 1, 2, 1, -1, 2,
    3, 5, 8, 4, -5, -6, -8, -11,
    -4, 0, -5, -1, -7, -12, -8, -16,
    -6, -6, 0, 2, -9, -9, -11, -3,
    -9, 2, 3, -1, -5, -13, 4, -20,
  ],
  // Queen EG
  [
    -9, 22, 22, 27, 27, 19, 10, 20,
    -17, 20, 32, 41, 58, 25, 30, 0,
    -20, 6, 9, 49, 47, 35, 19, 9,
    3, 22, 24, 45, 57, 40, 57, 36,
    -18, 28, 19, 47, 31, 34, 39, 23,
    -16, -27, 15, 6, 9, 17, 10, 5,
    -22, -23, -30, -16, -16, -23, -36, -32,
    -33, -28, -22, -43, -5, -32, -20, -41,
  ],
  // King EG
  [
    -74, -35, -18, -18, -11, 15, 4, -17,
    -12, 17, 14, 17, 17, 38, 23, 11,
    10, 17, 23, 15, 20, 45, 44, 13,
    -8, 22, 24, 27, 26, 33, 26, 3,
    -18, -4, 21, 24, 27, 23, 9, -11,
    -19, -3, 11, 21, 23, 16, 7, -9,
    -27, -11, 4, 13, 14, 4, -5, -17,
    -53, -34, -21, -11, -28, -14, -24, -43,
  ],
];

// Internal 64-square board parsed from FEN in Lingyun coordinates (a1 = 0 .. h8 = 63)
// Piece codes: -1 = empty, 0..5 = White P,N,B,R,Q,K, 6..11 = Black P,N,B,R,Q,K
export interface FastBoard {
  squares: Int8Array; // length 64
  turn: 0 | 1; // 0 = white, 1 = black
  castling: number; // bit 0=WK, 1=WQ, 2=BK, 3=BQ
  kingSq: [number, number]; // [whiteKing, blackKing]
  pieceCount: number;
}

const PIECE_CHAR_MAP: Record<string, number> = {
  P: 0,
  N: 1,
  B: 2,
  R: 3,
  Q: 4,
  K: 5,
  p: 6,
  n: 7,
  b: 8,
  r: 9,
  q: 10,
  k: 11,
};

export function parseFenToFastBoard(fen: string): FastBoard {
  const squares = new Int8Array(64).fill(-1);
  const parts = fen.trim().split(/\s+/);
  const rows = parts[0].split('/');
  let kingW = -1;
  let kingB = -1;
  let pieceCount = 0;

  for (let r = 0; r < 8; r++) {
    const rank = 7 - r;
    let file = 0;
    const row = rows[r] ?? '';
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch >= '1' && ch <= '8') {
        file += ch.charCodeAt(0) - 48;
      } else {
        const pidx = PIECE_CHAR_MAP[ch];
        if (pidx !== undefined && file < 8) {
          const sq = rank * 8 + file;
          squares[sq] = pidx;
          pieceCount++;
          if (pidx === 5) kingW = sq;
          else if (pidx === 11) kingB = sq;
        }
        file++;
      }
    }
  }

  const turn: 0 | 1 = parts[1] === 'b' ? 1 : 0;
  const castlingStr = parts[2] ?? '-';
  let castling = 0;
  if (castlingStr.includes('K')) castling |= 1;
  if (castlingStr.includes('Q')) castling |= 2;
  if (castlingStr.includes('k')) castling |= 4;
  if (castlingStr.includes('q')) castling |= 8;

  return {
    squares,
    turn,
    castling,
    kingSq: [kingW, kingB],
    pieceCount,
  };
}

/**
 * Exact Lingyun Tapered PeSTO evaluation (centipawns relative to side to move).
 */
export function evaluatePesto(board: FastBoard): number {
  let mgScore = 0;
  let egScore = 0;
  let phase = 0;
  let wBishops = 0;
  let bBishops = 0;

  for (let sq = 0; sq < 64; sq++) {
    const pidx = board.squares[sq];
    if (pidx < 0) continue;
    if (pidx < 6) {
      const idx = sq ^ 56;
      mgScore += MG_VALUE[pidx] + MG_TABLE[pidx][idx];
      egScore += EG_VALUE[pidx] + EG_TABLE[pidx][idx];
      phase += PHASE_INC[pidx];
      if (pidx === PIECE_BISHOP) wBishops++;
    } else {
      const kind = pidx - 6;
      mgScore -= MG_VALUE[kind] + MG_TABLE[kind][sq];
      egScore -= EG_VALUE[kind] + EG_TABLE[kind][sq];
      phase += PHASE_INC[kind];
      if (kind === PIECE_BISHOP) bBishops++;
    }
  }

  if (wBishops >= 2) {
    mgScore += BISHOP_PAIR_MG;
    egScore += BISHOP_PAIR_EG;
  }
  if (bBishops >= 2) {
    mgScore -= BISHOP_PAIR_MG;
    egScore -= BISHOP_PAIR_EG;
  }

  const mgPhase = Math.min(phase, MAX_PHASE);
  const egPhase = MAX_PHASE - mgPhase;
  const whiteCp = Math.trunc((mgScore * mgPhase + egScore * egPhase) / MAX_PHASE);
  return board.turn === 0 ? whiteCp : -whiteCp;
}

const KNIGHT_DELTAS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
] as const;

const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
const QUEEN_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS] as const;

function getRingMask(ks: number): Uint8Array {
  const mask = new Uint8Array(64);
  if (ks < 0) return mask;
  const kf = ks & 7;
  const kr = ks >> 3;
  for (let dr = -1; dr <= 1; dr++) {
    for (let df = -1; df <= 1; df++) {
      if (dr === 0 && df === 0) continue;
      const r = kr + dr;
      const f = kf + df;
      if (r >= 0 && r < 8 && f >= 0 && f < 8) {
        mask[r * 8 + f] = 1;
      }
    }
  }
  return mask;
}

function attacksRingAndTargets(
  board: FastBoard,
  sq: number,
  kind: number,
  ring: Uint8Array,
  enemyColor: 0 | 1
): { hitsRing: boolean; captures: number } {
  const sf = sq & 7;
  const sr = sq >> 3;
  let hitsRing = false;
  let captures = 0;

  if (kind === PIECE_KNIGHT) {
    for (const [dr, df] of KNIGHT_DELTAS) {
      const r = sr + dr;
      const f = sf + df;
      if (r >= 0 && r < 8 && f >= 0 && f < 8) {
        const t = r * 8 + f;
        if (ring[t]) hitsRing = true;
        const p = board.squares[t];
        if (p >= 0 && (p >= 6 ? 1 : 0) === enemyColor) captures++;
      }
    }
    return { hitsRing, captures };
  }

  const dirs =
    kind === PIECE_BISHOP
      ? BISHOP_DIRS
      : kind === PIECE_ROOK
        ? ROOK_DIRS
        : QUEEN_DIRS;

  for (const [dr, df] of dirs) {
    let r = sr + dr;
    let f = sf + df;
    while (r >= 0 && r < 8 && f >= 0 && f < 8) {
      const t = r * 8 + f;
      if (ring[t]) hitsRing = true;
      const p = board.squares[t];
      if (p >= 0) {
        if ((p >= 6 ? 1 : 0) === enemyColor) captures++;
        break;
      }
      r += dr;
      f += df;
    }
  }

  return { hitsRing, captures };
}

export function dangerDampFromPair(dangerSelf: number, dangerEnemy: number): number {
  const ds = Math.max(0, Math.min(64, dangerSelf));
  const de = Math.max(0, Math.min(64, dangerEnemy));
  const maxDanger = Math.max(ds, de);
  return 1000 - Math.trunc((500 * maxDanger) / 64);
}

/**
 * Exact 32-dimension Threat Signal Vector T[32] ported from Lingyun-1.md §2.2
 */
export function extractThreatVector(board: FastBoard): ThreatBreakdown {
  const t = new Array<number>(32).fill(0);
  const us = board.turn;
  const them: 0 | 1 = us === 0 ? 1 : 0;
  const kingUs = board.kingSq[us];
  const kingThem = board.kingSq[them];
  const ringUs = getRingMask(kingUs);
  const ringThem = getRingMask(kingThem);

  let tension = 0;
  const countsUs = [0, 0, 0, 0, 0, 0];
  const countsThem = [0, 0, 0, 0, 0, 0];
  let advPawnsUs = 0;
  let advPawnsThem = 0;
  let penHeavyUs = 0;
  let penHeavyThem = 0;
  let stormPawns = 0;

  for (let sq = 0; sq < 64; sq++) {
    const p = board.squares[sq];
    if (p < 0) continue;
    const color: 0 | 1 = p >= 6 ? 1 : 0;
    const kind = p % 6;
    const r = sq >> 3;
    const f = sq & 7;

    if (color === us) {
      countsUs[kind]++;
      if (kind === PIECE_PAWN) {
        const dr = us === 0 ? 1 : -1;
        for (const df of [-1, 1]) {
          const nr = r + dr;
          const nf = f + df;
          if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
            const tp = board.squares[nr * 8 + nf];
            if (tp >= 0 && (tp >= 6 ? 1 : 0) === them) tension++;
          }
        }
        if ((us === 0 && r >= 4) || (us === 1 && r <= 3)) advPawnsUs++;
      } else if (kind >= PIECE_KNIGHT && kind <= PIECE_QUEEN) {
        const res = attacksRingAndTargets(board, sq, kind, ringThem, them);
        if (res.hitsRing) t[4 + (kind - 1)]++;
        tension += res.captures;
        if (
          (kind === PIECE_ROOK || kind === PIECE_QUEEN) &&
          ((us === 0 && r >= 6) || (us === 1 && r <= 1))
        ) {
          penHeavyUs++;
        }
      } else if (kind === PIECE_KING) {
        for (let ksq = 0; ksq < 64; ksq++) {
          if (ringUs[ksq]) {
            const tp = board.squares[ksq];
            if (tp >= 0 && (tp >= 6 ? 1 : 0) === them) tension++;
          }
        }
      }
    } else {
      countsThem[kind]++;
      if (kind === PIECE_PAWN) {
        if ((them === 0 && r >= 4) || (them === 1 && r <= 3)) advPawnsThem++;
      } else if (kind >= PIECE_KNIGHT && kind <= PIECE_QUEEN) {
        const res = attacksRingAndTargets(board, sq, kind, ringUs, us);
        if (res.hitsRing) t[kind - 1]++;
        if (
          (kind === PIECE_ROOK || kind === PIECE_QUEEN) &&
          ((them === 0 && r >= 6) || (them === 1 && r <= 1))
        ) {
          penHeavyThem++;
        }
      }
    }

    if (kind === PIECE_PAWN) {
      if ((color === 0 && r >= 4) || (color === 1 && r <= 3)) stormPawns++;
    }
  }

  // Pawn shield, open files, safe ring squares, sliders, 5x5 king danger box
  const fillKingMetrics = (
    ks: number,
    ring: Uint8Array,
    ownColor: 0 | 1,
    enemyColor: 0 | 1,
    idxOffset: 0 | 1
  ) => {
    if (ks < 0) return;
    const kf = ks & 7;
    const kr = ks >> 3;

    // Pawn shield: own pawns in 1-2 ranks in front/around king
    let shield = 0;
    const dir = ownColor === 0 ? 1 : -1;
    for (let step = 1; step <= 2; step++) {
      const r = kr + dir * step;
      if (r < 0 || r >= 8) continue;
      for (let df = -1; df <= 1; df++) {
        const f = kf + df;
        if (f < 0 || f >= 8) continue;
        const p = board.squares[r * 8 + f];
        if (p === ownColor * 6 + PIECE_PAWN) shield++;
      }
    }
    t[8 + idxOffset] = shield;

    // Open file to king
    let lowestPawnRank = 8;
    for (let r = 0; r < 8; r++) {
      const p = board.squares[r * 8 + kf];
      if (p === PIECE_PAWN || p === 6 + PIECE_PAWN) {
        lowestPawnRank = r;
        break;
      }
    }
    t[10 + idxOffset] = lowestPawnRank;

    // Empty squares in king ring
    let emptyRing = 0;
    for (let s = 0; s < 64; s++) {
      if (ring[s] && board.squares[s] < 0) emptyRing++;
    }
    t[12 + idxOffset] = emptyRing;

    // Enemy sliders count
    const enemyCounts = enemyColor === us ? countsUs : countsThem;
    t[14 + idxOffset] = enemyCounts[PIECE_BISHOP] + enemyCounts[PIECE_ROOK] + enemyCounts[PIECE_QUEEN];

    // 5x5 danger box enemy occupancy
    let boxEnemies = 0;
    for (let dr = -2; dr <= 2; dr++) {
      for (let df = -2; df <= 2; df++) {
        const r = kr + dr;
        const f = kf + df;
        if (r >= 0 && r < 8 && f >= 0 && f < 8) {
          const p = board.squares[r * 8 + f];
          if (p >= 0 && (p >= 6 ? 1 : 0) === enemyColor) boxEnemies++;
        }
      }
    }
    t[16 + idxOffset] = boxEnemies;
  };

  fillKingMetrics(kingUs, ringUs, us, them, 0);
  fillKingMetrics(kingThem, ringThem, them, us, 1);

  const wCastle = (board.castling & 3) !== 0;
  const bCastle = (board.castling & 12) !== 0;
  t[18] = wCastle && bCastle ? 1 : 0;
  t[19] = stormPawns;

  t[20] =
    (countsUs[0] - countsThem[0]) * 100 +
    (countsUs[1] - countsThem[1]) * 320 +
    (countsUs[2] - countsThem[2]) * 330 +
    (countsUs[3] - countsThem[3]) * 500 +
    (countsUs[4] - countsThem[4]) * 900;

  const minorDiff = countsUs[1] + countsUs[2] - (countsThem[1] + countsThem[2]);
  t[21] = minorDiff;
  t[22] = (countsUs[3] - countsThem[3]) * 2 - minorDiff;
  t[23] = countsUs[4] - countsThem[4];

  t[24] = advPawnsUs;
  t[25] = advPawnsThem;
  t[26] = penHeavyUs;
  t[27] = penHeavyThem;

  const nonPawns =
    countsUs[1] + countsUs[2] + countsUs[3] + countsUs[4] +
    countsThem[1] + countsThem[2] + countsThem[3] + countsThem[4];
  t[28] = nonPawns;
  t[29] = countsUs[0] + countsThem[0];
  t[30] = tension;
  t[31] = (countsUs[2] >= 2 ? 1 : 0) - (countsThem[2] >= 2 ? 1 : 0);

  const dangerSelf = t[16];
  const dangerEnemy = t[17];
  const dangerDamp = dangerDampFromPair(dangerSelf, dangerEnemy);

  const ringIncoming = t[0] + t[1] + t[2] + t[3];
  const ringOutgoing = t[4] + t[5] + t[6] + t[7];

  const groups: ThreatGroupMetric[] = [
    {
      id: 'king-ring',
      label: 'King-Ring Pressure',
      dims: 'T[0..7]',
      summary: `In ${ringIncoming} · Out ${ringOutgoing}`,
      score: Math.min(100, (ringIncoming + ringOutgoing) * 14),
      values: t.slice(0, 8),
    },
    {
      id: 'pawn-shield',
      label: 'Pawn Shield Integrity',
      dims: 'T[8..9]',
      summary: `Us ${t[8]} · Opp ${t[9]}`,
      score: Math.min(100, Math.round(((t[8] + t[9]) / 6) * 100)),
      values: t.slice(8, 10),
    },
    {
      id: 'open-files',
      label: 'King Corridor Files',
      dims: 'T[10..11]',
      summary: `Us ${t[10] === 8 ? 'Open' : `Rank ${t[10] + 1}`} · Opp ${t[11] === 8 ? 'Open' : `Rank ${t[11] + 1}`}`,
      score: Math.min(100, Math.round(((t[10] + t[11]) / 16) * 100)),
      values: t.slice(10, 12),
    },
    {
      id: 'king-mobility',
      label: 'King Ring Mobility',
      dims: 'T[12..13]',
      summary: `${t[12]} / ${t[13]} open squares`,
      score: Math.min(100, Math.round(((t[12] + t[13]) / 16) * 100)),
      values: t.slice(12, 14),
    },
    {
      id: 'tactical-sliders',
      label: 'Direct Slider Pressure',
      dims: 'T[14..15]',
      summary: `Opp ${t[14]} · Us ${t[15]} sliders`,
      score: Math.min(100, Math.round(((t[14] + t[15]) / 10) * 100)),
      values: t.slice(14, 16),
    },
    {
      id: 'king-danger',
      label: '5×5 King Danger Index',
      dims: 'T[16..17]',
      summary: `Self ${dangerSelf} · Enemy ${dangerEnemy}`,
      score: Math.min(100, Math.max(dangerSelf, dangerEnemy) * 16),
      values: t.slice(16, 18),
    },
    {
      id: 'castling-storm',
      label: 'Castling & Pawn Storm',
      dims: 'T[18..19]',
      summary: `${t[18] ? 'Both rights' : 'Settled'} · ${t[19]} storm pawns`,
      score: Math.min(100, t[19] * 14),
      values: t.slice(18, 20),
    },
    {
      id: 'material-imbalance',
      label: 'Material Imbalance',
      dims: 'T[20..23]',
      summary: `${t[20] >= 0 ? '+' : ''}${(t[20] / 100).toFixed(1)} · Min ${t[21] >= 0 ? '+' : ''}${t[21]}`,
      score: Math.min(100, Math.round((Math.abs(t[20]) / 900) * 100)),
      values: t.slice(20, 24),
    },
    {
      id: 'activity-penetration',
      label: 'Passed & Penetration',
      dims: 'T[24..27]',
      summary: `Adv ${t[24]}/${t[25]} · 7th ${t[26]}/${t[27]}`,
      score: Math.min(100, (t[24] + t[25] + (t[26] + t[27]) * 2) * 10),
      values: t.slice(24, 28),
    },
    {
      id: 'phase-tension',
      label: 'Phase & Board Tension',
      dims: 'T[28..31]',
      summary: `${t[28]} pieces · ${t[30]} captures`,
      score: Math.min(100, t[30] * 10),
      values: t.slice(28, 32),
    },
  ];

  return {
    raw: t,
    dangerSelf,
    dangerEnemy,
    dangerDamp,
    groups,
  };
}

/**
 * Convert centipawn score (White POV) into calibrated WDL permille [win, draw, loss].
 */
export function cpToWdl(whiteCp: number, pieceCount = 24): [number, number, number] {
  const clamped = Math.max(-2500, Math.min(2500, whiteCp));
  const m = Math.max(8, Math.min(32, pieceCount)) / 32;
  const a = 120 + 180 * m;
  const b = 60 + 40 * m;
  const winProb = 1 / (1 + Math.exp(-(clamped - a) / b));
  const lossProb = 1 / (1 + Math.exp(-(-clamped - a) / b));
  const win = Math.round(winProb * 1000);
  const loss = Math.round(lossProb * 1000);
  const draw = Math.max(0, 1000 - win - loss);
  return [win, draw, loss];
}
