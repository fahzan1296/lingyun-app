import React, { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { ChessPieceSvg } from './ChessPieces';

export type BoardTheme = 'walnut' | 'slate' | 'forest' | 'stone';

export const BOARD_PALETTES: Record<
  BoardTheme,
  { label: string; light: string; dark: string; lightCoord: string; darkCoord: string }
> = {
  walnut: {
    label: 'Walnut',
    light: '#E9DFCD',
    dark: '#8D7557',
    lightCoord: '#705A40',
    darkCoord: '#EFE7D8',
  },
  slate: {
    label: 'Slate',
    light: '#DDE2E6',
    dark: '#586A7D',
    lightCoord: '#435364',
    darkCoord: '#E5EAEF',
  },
  forest: {
    label: 'Club',
    light: '#ECEBD0',
    dark: '#6D8C54',
    lightCoord: '#4F6A3A',
    darkCoord: '#F3F2DF',
  },
  stone: {
    label: 'Ink Stone',
    light: '#E1E0DC',
    dark: '#6E7277',
    lightCoord: '#4D5156',
    darkCoord: '#ECEBE8',
  },
};

export interface BoardArrow {
  from: string;
  to: string;
  color: string;
  opacity?: number;
}

interface ChessBoardProps {
  fen: string;
  orientation: 'w' | 'b';
  boardTheme: BoardTheme;
  interactive: boolean;
  lastMove: { from: string; to: string } | null;
  arrows: BoardArrow[];
  evalWhiteCp: number;
  mateIn: number | null;
  showEvalBar: boolean;
  showCoordinates: boolean;
  showLegalHints: boolean;
  autoQueen: boolean;
  editorMode?: boolean;
  onEditorSquareClick?: (sq: string) => void;
  promotionTitle?: string;
  cancelLabel?: string;
  onMove: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

function squareToPercent(sq: string, orientation: 'w' | 'b'): { x: number; y: number } {
  const file = sq.charCodeAt(0) - 97;
  const rank = parseInt(sq[1], 10) - 1;
  const col = orientation === 'w' ? file : 7 - file;
  const row = orientation === 'w' ? 7 - rank : rank;
  return {
    x: (col + 0.5) * 12.5,
    y: (row + 0.5) * 12.5,
  };
}

function formatEvalLabel(cp: number, mateIn: number | null): string {
  if (mateIn !== null) {
    return `${mateIn > 0 ? '+' : '-'}M${Math.abs(mateIn)}`;
  }
  const pawns = cp / 100;
  const abs = Math.abs(pawns);
  const str = abs >= 10 ? abs.toFixed(0) : abs.toFixed(1);
  if (Math.abs(cp) < 10) return '0.0';
  return `${cp > 0 ? '+' : '-'}${str}`;
}

/** Parse FEN placement directly so partial/custom editor boards render cleanly even without kings */
function parseBoardGrid(
  fen: string
): Map<string, { color: 'w' | 'b'; type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k' }> {
  const map = new Map<string, { color: 'w' | 'b'; type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k' }>();
  const rows = (fen.split(' ')[0] ?? '').split('/');
  for (let r = 0; r < Math.min(8, rows.length); r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        f += ch.charCodeAt(0) - 48;
      } else {
        const lower = ch.toLowerCase();
        if ('pnbrqk'.includes(lower) && f < 8) {
          const sq = `${FILES[f]}${8 - r}`;
          map.set(sq, {
            color: ch === ch.toUpperCase() ? 'w' : 'b',
            type: lower as 'p' | 'n' | 'b' | 'r' | 'q' | 'k',
          });
        }
        f++;
      }
    }
  }
  return map;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation,
  boardTheme,
  interactive,
  lastMove,
  arrows,
  evalWhiteCp,
  mateIn,
  showEvalBar,
  showCoordinates,
  showLegalHints,
  autoQueen,
  editorMode = false,
  onEditorSquareClick,
  promotionTitle = 'Choose promotion piece',
  cancelLabel = 'Cancel',
  onMove,
}) => {
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: 'w' | 'b';
  } | null>(null);

  const pieceGrid = useMemo(() => parseBoardGrid(fen), [fen]);

  const chess = useMemo(() => {
    if (editorMode) return null;
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen, editorMode]);

  const legalMovesForSelected = useMemo(() => {
    if (editorMode || !chess || !selectedSquare || !interactive) {
      return new Map<string, boolean>();
    }
    const map = new Map<string, boolean>();
    const moves = chess.moves({ square: selectedSquare as Square, verbose: true });
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, editorMode, selectedSquare, interactive]);

  const kingInCheckSq = useMemo(() => {
    if (editorMode || !chess || !chess.inCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (cell && cell.type === 'k' && cell.color === turn) {
          return cell.square;
        }
      }
    }
    return null;
  }, [chess, editorMode]);

  const tryCommitMove = (from: string, to: string) => {
    if (editorMode || !interactive || !chess) return;
    const matching = chess
      .moves({ square: from as Square, verbose: true })
      .filter((m) => m.to === to);
    if (matching.length === 0) return;

    const isPromotion = matching.some((m) => Boolean(m.promotion));
    if (isPromotion) {
      if (autoQueen) {
        onMove(from, to, 'q');
        setSelectedSquare(null);
        return;
      }
      setPendingPromotion({ from, to, color: chess.turn() });
      setSelectedSquare(null);
      return;
    }

    const ok = onMove(from, to);
    if (ok) {
      setSelectedSquare(null);
    }
  };

  const handleSquareClick = (sq: string) => {
    if (editorMode) {
      onEditorSquareClick?.(sq);
      return;
    }
    if (!interactive || !chess) return;

    if (selectedSquare && legalMovesForSelected.has(sq)) {
      tryCommitMove(selectedSquare, sq);
      return;
    }

    const piece = chess.get(sq as Square);
    if (piece && piece.color === chess.turn()) {
      setSelectedSquare(sq === selectedSquare ? null : sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const whiteBarPct = useMemo(() => {
    if (mateIn !== null) return mateIn > 0 ? 97 : 3;
    const clamped = Math.max(-1000, Math.min(1000, evalWhiteCp));
    const sig = 1 / (1 + Math.exp(-clamped / 260));
    return Math.round(Math.max(4, Math.min(96, sig * 100)));
  }, [evalWhiteCp, mateIn]);

  const evalLabel = formatEvalLabel(evalWhiteCp, mateIn);
  const whiteWinning = mateIn !== null ? mateIn > 0 : evalWhiteCp >= 0;
  const palette = BOARD_PALETTES[boardTheme];

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  return (
    <div className="flex items-stretch gap-2.5 select-none w-full">
      {/* Vertical Evaluation Bar */}
      {showEvalBar && !editorMode && (
        <div
          className="relative w-7 sm:w-8 shrink-0 rounded-md overflow-hidden border border-[#141C24]/15 dark:border-[#F5F1E8]/12 bg-[#1D242C] flex flex-col justify-between"
          aria-label={`Position evaluation ${evalLabel}`}
        >
          <div
            className="w-full transition-all duration-300 ease-out"
            style={{
              height: `${orientation === 'w' ? 100 - whiteBarPct : whiteBarPct}%`,
              backgroundColor: orientation === 'w' ? '#1C2229' : '#F2ECE0',
            }}
          />
          <div
            className="w-full flex-1 transition-all duration-300 ease-out"
            style={{
              backgroundColor: orientation === 'w' ? '#F2ECE0' : '#1C2229',
            }}
          />
          <span
            className={`absolute left-0 right-0 text-center font-mono text-[10px] font-semibold tabular-nums leading-none px-0.5 pointer-events-none ${
              (orientation === 'w' ? whiteWinning : !whiteWinning)
                ? 'bottom-1.5 text-[#141C24]'
                : 'top-1.5 text-[#F5F1E8]'
            }`}
          >
            {evalLabel}
          </span>
        </div>
      )}

      {/* 8x8 Board Container */}
      <div
        className={`chess-board-surface relative flex-1 aspect-square rounded-md overflow-hidden border shadow-sm ${
          editorMode
            ? 'border-[#B8965A] ring-1 ring-[#B8965A]/40'
            : 'border-[#141C24]/20 dark:border-[#F5F1E8]/15'
        }`}
      >
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, fIdx) => {
              const sq = `${file}${rank}`;
              const isLight = (rIdx + fIdx) % 2 === 0;
              const piece = pieceGrid.get(sq);
              const isSelected = !editorMode && selectedSquare === sq;
              const isLastMove =
                !editorMode && (lastMove?.from === sq || lastMove?.to === sq);
              const isLegalTarget =
                !editorMode && showLegalHints && legalMovesForSelected.has(sq);
              const isCaptureTarget =
                !editorMode && legalMovesForSelected.get(sq) === true;
              const isKingCheck = !editorMode && kingInCheckSq === sq;

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  onDragOver={(e) => {
                    if (interactive && !editorMode) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (editorMode) return;
                    const from = e.dataTransfer.getData('text/plain') || dragFrom;
                    if (from && from !== sq) {
                      tryCommitMove(from, sq);
                    }
                    setDragFrom(null);
                  }}
                  style={{
                    backgroundColor: isLight ? palette.light : palette.dark,
                  }}
                  className={`relative w-full h-full flex items-center justify-center p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B8965A] ${
                    editorMode ? 'cursor-crosshair hover:brightness-105' : ''
                  }`}
                  aria-label={`${sq}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}
                >
                  {isLastMove && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: 'rgba(184, 150, 90, 0.42)' }}
                    />
                  )}

                  {isSelected && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: 'rgba(184, 150, 90, 0.62)' }}
                    />
                  )}

                  {isKingCheck && (
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(200,62,43,0.88) 0%, rgba(200,62,43,0.45) 62%, transparent 80%)',
                      }}
                    />
                  )}

                  {showCoordinates && fIdx === 0 && (
                    <span
                      className="absolute top-0.5 left-1 font-mono text-[10px] font-semibold leading-none pointer-events-none"
                      style={{ color: isLight ? palette.lightCoord : palette.darkCoord }}
                    >
                      {rank}
                    </span>
                  )}

                  {showCoordinates && rIdx === 7 && (
                    <span
                      className="absolute bottom-0.5 right-1 font-mono text-[10px] font-semibold leading-none pointer-events-none"
                      style={{ color: isLight ? palette.lightCoord : palette.darkCoord }}
                    >
                      {file}
                    </span>
                  )}

                  {isLegalTarget && !isCaptureTarget && (
                    <span className="w-[28%] h-[28%] rounded-full bg-[#141C24]/28 pointer-events-none z-10" />
                  )}
                  {isLegalTarget && isCaptureTarget && (
                    <span className="absolute inset-[6%] rounded-full border-[3.5px] border-[#141C24]/35 pointer-events-none z-10" />
                  )}

                  {piece && (
                    <div
                      draggable={!editorMode && interactive && chess?.turn() === piece.color}
                      onDragStart={(e) => {
                        if (editorMode || !interactive || !chess || piece.color !== chess.turn()) {
                          return;
                        }
                        e.dataTransfer.setData('text/plain', sq);
                        setDragFrom(sq);
                        setSelectedSquare(sq);
                      }}
                      onDragEnd={() => setDragFrom(null)}
                      className={`w-[88%] h-[88%] z-20 transition-transform duration-150 ${
                        !editorMode && interactive && chess?.turn() === piece.color
                          ? 'cursor-grab active:cursor-grabbing hover:scale-[1.04]'
                          : ''
                      }`}
                    >
                      <ChessPieceSvg color={piece.color} type={piece.type} />
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* SVG Best-Move / Hint Arrows */}
        {!editorMode && arrows.length > 0 && (
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full pointer-events-none z-30"
          >
            <defs>
              {arrows.map((arrow, idx) => (
                <marker
                  key={`m-${idx}`}
                  id={`arrow-head-${idx}`}
                  markerWidth="4"
                  markerHeight="4"
                  refX="2.5"
                  refY="2"
                  orient="auto"
                >
                  <path d="M0,0.4 L3.2,2 L0,3.6 Z" fill={arrow.color} />
                </marker>
              ))}
            </defs>
            {arrows.map((arrow, idx) => {
              const p1 = squareToPercent(arrow.from, orientation);
              const p2 = squareToPercent(arrow.to, orientation);
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const len = Math.hypot(dx, dy) || 1;
              const shrink = 0;
              const x2 = p2.x - (dx / len) * shrink;
              const y2 = p2.y - (dy / len) * shrink;
              return (
                <line
                  key={`${arrow.from}-${arrow.to}-${idx}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={x2}
                  y2={y2}
                  stroke={arrow.color}
                  strokeWidth={idx === 0 ? 1.85 : 1.35}
                  strokeLinecap="round"
                  strokeOpacity={arrow.opacity ?? (idx === 0 ? 0.85 : 0.55)}
                  markerEnd={`url(#arrow-head-${idx})`}
                />
              );
            })}
          </svg>
        )}

        {/* Pawn Promotion Dialog */}
        {pendingPromotion && (
          <div className="absolute inset-0 z-40 bg-[#141C24]/70 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-[#FCFBF7] dark:bg-[#181B20] border border-[#141C24]/15 dark:border-[#F5F1E8]/15 rounded-lg p-4 shadow-xl max-w-xs w-full">
              <p className="text-sm font-medium text-[#141C24] dark:text-[#F5F1E8] mb-3">
                {promotionTitle}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                  <button
                    key={promo}
                    type="button"
                    onClick={() => {
                      onMove(pendingPromotion.from, pendingPromotion.to, promo);
                      setPendingPromotion(null);
                    }}
                    className="aspect-square rounded-md border border-[#141C24]/12 dark:border-[#F5F1E8]/12 hover:border-[#B8965A] bg-[#F5F1E8] dark:bg-[#141C24] p-2 transition-colors flex items-center justify-center"
                    aria-label={`Promote to ${promo}`}
                  >
                    <ChessPieceSvg color={pendingPromotion.color} type={promo} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPendingPromotion(null)}
                className="mt-3 w-full py-2 text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] transition-colors"
              >
                {cancelLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
