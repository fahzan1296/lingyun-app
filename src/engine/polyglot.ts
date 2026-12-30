// Exact Polyglot (.bin) opening book reader for Lingyun's Perfect2023.bin
// Ported from lingyun/tools/lichess/src/engine/book/polyglot.rs

import { POLYGLOT_RANDOM64 } from './polyglotKeys';
import { parseFenToFastBoard, PIECE_PAWN } from './psqt';
import type { BookMoveEntry } from './types';

const ENTRY_SIZE = 16;
const FILES = 'abcdefgh';
const PROMO_CHARS = ['', 'n', 'b', 'r', 'q'] as const;

export interface PolyglotRawEntry {
  key: bigint;
  rawMove: number;
  weight: number;
}

export class PolyglotBook {
  private entries: PolyglotRawEntry[] = [];

  constructor(buffer?: ArrayBuffer) {
    if (buffer) {
      this.load(buffer);
    }
  }

  get size(): number {
    return this.entries.length;
  }

  load(buffer: ArrayBuffer): number {
    const view = new DataView(buffer);
    const count = Math.floor(buffer.byteLength / ENTRY_SIZE);
    const list: PolyglotRawEntry[] = new Array(count);
    for (let i = 0; i < count; i++) {
      const off = i * ENTRY_SIZE;
      const key = view.getBigUint64(off, false);
      const rawMove = view.getUint16(off + 8, false);
      const weight = view.getUint16(off + 10, false);
      list[i] = { key, rawMove, weight };
    }
    this.entries = list;
    return count;
  }

  probe(fen: string): BookMoveEntry[] {
    if (this.entries.length === 0) return [];
    const key = polyglotHashFromFen(fen);

    // Binary search for first matching key
    let lo = 0;
    let hi = this.entries.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.entries[mid].key < key) lo = mid + 1;
      else hi = mid;
    }

    const found: { uci: string; weight: number }[] = [];
    let totalWeight = 0;
    for (let i = lo; i < this.entries.length && this.entries[i].key === key; i++) {
      const entry = this.entries[i];
      const uci = decodePolyglotMove(entry.rawMove, fen);
      if (uci && entry.weight > 0) {
        found.push({ uci, weight: entry.weight });
        totalWeight += entry.weight;
      }
    }

    if (found.length === 0 || totalWeight === 0) return [];

    found.sort((a, b) => b.weight - a.weight);
    return found.map((item) => ({
      uci: item.uci,
      weight: item.weight,
      probability: Math.round((item.weight / totalWeight) * 1000) / 10,
    }));
  }

  pickWeightedMove(fen: string): string | null {
    const moves = this.probe(fen);
    if (moves.length === 0) return null;
    const total = moves.reduce((acc, m) => acc + m.weight, 0);
    let r = Math.random() * total;
    for (const m of moves) {
      r -= m.weight;
      if (r <= 0) return m.uci;
    }
    return moves[0].uci;
  }
}

export function polyglotHashFromFen(fen: string): bigint {
  const board = parseFenToFastBoard(fen);
  let h = 0n;

  for (let sq = 0; sq < 64; sq++) {
    const p = board.squares[sq];
    if (p < 0) continue;
    const color = p >= 6 ? 1 : 0; // 0=white, 1=black
    const kind = p % 6; // 0=P..5=K
    const polyPiece = kind * 2 + (color ^ 1); // 0=bP, 1=wP..10=bK, 11=wK
    h ^= POLYGLOT_RANDOM64[64 * polyPiece + sq];
  }

  if (board.castling & 1) h ^= POLYGLOT_RANDOM64[768];
  if (board.castling & 2) h ^= POLYGLOT_RANDOM64[769];
  if (board.castling & 4) h ^= POLYGLOT_RANDOM64[770];
  if (board.castling & 8) h ^= POLYGLOT_RANDOM64[771];

  // En passant file only hashed if an opponent pawn can legally capture en passant
  const parts = fen.trim().split(/\s+/);
  const epStr = parts[3] ?? '-';
  if (epStr !== '-' && epStr.length === 2) {
    const epFile = epStr.charCodeAt(0) - 97;
    if (epFile >= 0 && epFile < 8) {
      const pawnRank = board.turn === 0 ? 4 : 3;
      const ownPawn = board.turn * 6 + PIECE_PAWN;
      const leftOk = epFile > 0 && board.squares[pawnRank * 8 + (epFile - 1)] === ownPawn;
      const rightOk = epFile < 7 && board.squares[pawnRank * 8 + (epFile + 1)] === ownPawn;
      if (leftOk || rightOk) {
        h ^= POLYGLOT_RANDOM64[772 + epFile];
      }
    }
  }

  if (board.turn === 0) {
    h ^= POLYGLOT_RANDOM64[780];
  }

  return h;
}

function decodePolyglotMove(raw: number, fen: string): string {
  const toFile = raw & 7;
  const toRank = (raw >> 3) & 7;
  const fromFile = (raw >> 6) & 7;
  const fromRank = (raw >> 9) & 7;
  const promo = (raw >> 12) & 7;

  const fromSq = `${FILES[fromFile]}${fromRank + 1}`;
  let toSq = `${FILES[toFile]}${toRank + 1}`;

  // Convert Polyglot castling encoding (king captures own rook) to standard UCI
  const board = parseFenToFastBoard(fen);
  const fromIdx = fromRank * 8 + fromFile;
  const piece = board.squares[fromIdx];
  if (piece === 5 || piece === 11) {
    if (fromSq === 'e1' && toSq === 'h1') toSq = 'g1';
    else if (fromSq === 'e1' && toSq === 'a1') toSq = 'c1';
    else if (fromSq === 'e8' && toSq === 'h8') toSq = 'g8';
    else if (fromSq === 'e8' && toSq === 'a8') toSq = 'c8';
  }

  const promoChar = promo >= 1 && promo <= 4 ? PROMO_CHARS[promo] : '';
  return `${fromSq}${toSq}${promoChar}`;
}
