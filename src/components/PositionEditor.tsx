import React from 'react';
import { Eraser, RotateCcw, Trash2, Check } from 'lucide-react';
import { ChessPieceSvg } from './ChessPieces';
import type { Translations } from '../i18n';

export type EditorBrush =
  | { kind: 'erase' }
  | { kind: 'piece'; color: 'w' | 'b'; type: 'k' | 'q' | 'r' | 'b' | 'n' | 'p' };

interface PositionEditorProps {
  brush: EditorBrush;
  editorFen: string;
  editorError: string | null;
  t: Translations;
  onSelectBrush: (brush: EditorBrush) => void;
  onSetTurn: (turn: 'w' | 'b') => void;
  onToggleCastling: (flag: 'K' | 'Q' | 'k' | 'q') => void;
  onClearBoard: () => void;
  onResetStart: () => void;
  onApply: () => void;
  onCancel: () => void;
}

const PIECE_TYPES = ['k', 'q', 'r', 'b', 'n', 'p'] as const;

export const PositionEditor: React.FC<PositionEditorProps> = ({
  brush,
  editorFen,
  editorError,
  t,
  onSelectBrush,
  onSetTurn,
  onToggleCastling,
  onClearBoard,
  onResetStart,
  onApply,
  onCancel,
}) => {
  const parts = editorFen.split(' ');
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const castling = parts[2] ?? '-';

  return (
    <div className="rounded-lg border border-[#B8965A]/45 bg-[#FCFBF7] dark:bg-[#181B20] p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
        <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
          {t.boardEditor}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]"
        >
          {t.cancel}
        </button>
      </div>

      <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.editorHint}</p>

      {/* Piece Palette */}
      <div className="space-y-2">
        {(['w', 'b'] as const).map((color) => (
          <div key={color} className="grid grid-cols-6 gap-1.5">
            {PIECE_TYPES.map((type) => {
              const active =
                brush.kind === 'piece' && brush.color === color && brush.type === type;
              return (
                <button
                  key={`${color}${type}`}
                  type="button"
                  onClick={() => onSelectBrush({ kind: 'piece', color, type })}
                  className={`aspect-square rounded-md p-1.5 border transition-colors flex items-center justify-center ${
                    active
                      ? 'border-[#B8965A] bg-[#B8965A]/20'
                      : 'border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#F5F1E8]/70 dark:bg-[#141C24] hover:border-[#B8965A]/60'
                  }`}
                  aria-label={`${color === 'w' ? 'White' : 'Black'} ${type}`}
                >
                  <ChessPieceSvg color={color} type={type} />
                </button>
              );
            })}
          </div>
        ))}

        {/* Erase & Board Utilities */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onSelectBrush({ kind: 'erase' })}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border text-xs font-medium transition-colors ${
              brush.kind === 'erase'
                ? 'border-[#C83E2B] bg-[#C83E2B]/15 text-[#C83E2B]'
                : 'border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-[#4E5A67] dark:text-[#B8C0CC]'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            {t.eraseSquare}
          </button>
          <button
            type="button"
            onClick={onResetStart}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.startPosition}
          </button>
          <button
            type="button"
            onClick={onClearBoard}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-xs font-medium text-[#C83E2B] hover:bg-[#C83E2B]/10 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.clearBoard}
          </button>
        </div>
      </div>

      {/* Turn & Castling Rights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#141C24]/10 dark:border-[#F5F1E8]/10">
        <div className="space-y-1.5">
          <span className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.sideToMove}</span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#141C24]/6 dark:bg-[#F5F1E8]/6">
            {(['w', 'b'] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => onSetTurn(side)}
                className={`py-1.5 rounded-sm text-xs font-medium transition-colors ${
                  turn === side
                    ? 'bg-[#FCFBF7] dark:bg-[#141C24] text-[#141C24] dark:text-[#F5F1E8] shadow-xs'
                    : 'text-[#4E5A67] dark:text-[#B8C0CC]'
                }`}
              >
                {side === 'w' ? t.white : t.black}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.castlingRights}</span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-md bg-[#141C24]/6 dark:bg-[#F5F1E8]/6">
            {(['K', 'Q', 'k', 'q'] as const).map((flag) => {
              const active = castling.includes(flag);
              return (
                <button
                  key={flag}
                  type="button"
                  onClick={() => onToggleCastling(flag)}
                  className={`py-1.5 rounded-sm font-mono text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#B8965A] text-[#141C24]'
                      : 'text-[#4E5A67] dark:text-[#B8C0CC]'
                  }`}
                >
                  {flag}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {editorError && <p className="text-xs text-[#C83E2B]">{editorError}</p>}

      <button
        type="button"
        onClick={onApply}
        className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-md bg-[#B8965A] text-[#141C24] text-sm font-semibold hover:bg-[#c7a568] transition-colors"
      >
        <Check className="w-4 h-4" />
        {t.applyPosition}
      </button>
    </div>
  );
};
