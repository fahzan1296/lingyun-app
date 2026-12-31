import React, { useState } from 'react';
import { Cpu, Palette } from 'lucide-react';
import { BOARD_PALETTES, type BoardTheme } from './ChessBoard';
import type { EngineOptions } from '../engine/types';
import { LANG_FULL_NAMES, type LangCode, type Translations } from '../i18n';

export type SettingsSectionId = 'appearance' | 'engine';

interface SettingsViewProps {
  lang: LangCode;
  t: Translations;
  isDark: boolean;
  boardTheme: BoardTheme;
  muted: boolean;
  showCoords: boolean;
  showEvalBar: boolean;
  autoQueen: boolean;
  showLegalHints: boolean;
  customDepth: number;
  customMovetimeMs: number;
  analyzeDepth: number;
  analyzeMovetimeMs: number;
  options: EngineOptions;
  onChangeLang: (lang: LangCode) => void;
  onToggleDark: (dark: boolean) => void;
  onChangeBoardTheme: (theme: BoardTheme) => void;
  onToggleMuted: () => void;
  onToggleCoords: () => void;
  onToggleEvalBar: () => void;
  onToggleAutoQueen: () => void;
  onToggleLegalHints: () => void;
  onChangePlayDepth: (d: number) => void;
  onChangePlayMovetime: (ms: number) => void;
  onChangeAnalyzeDepth: (d: number) => void;
  onChangeAnalyzeMovetime: (ms: number) => void;
  onUpdateOptions: (patch: Partial<EngineOptions>) => void;
}

const BOARD_THEMES: BoardTheme[] = ['walnut', 'slate', 'forest', 'stone'];

const PALETTE_LABEL_KEYS: Record<BoardTheme, keyof Translations> = {
  walnut: 'paletteWalnut',
  slate: 'paletteSlate',
  forest: 'paletteForest',
  stone: 'paletteStone',
};

function formatMs(ms: number): string {
  if (ms >= 1000) return `${(ms / 1000).toFixed(ms % 1000 === 0 ? 0 : 1)}s`;
  return `${ms}ms`;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  t,
  isDark,
  boardTheme,
  muted,
  showCoords,
  showEvalBar,
  autoQueen,
  showLegalHints,
  customDepth,
  customMovetimeMs,
  analyzeDepth,
  analyzeMovetimeMs,
  options,
  onChangeLang,
  onToggleDark,
  onChangeBoardTheme,
  onToggleMuted,
  onToggleCoords,
  onToggleEvalBar,
  onToggleAutoQueen,
  onToggleLegalHints,
  onChangePlayDepth,
  onChangePlayMovetime,
  onChangeAnalyzeDepth,
  onChangeAnalyzeMovetime,
  onUpdateOptions,
}) => {
  const [section, setSection] = useState<SettingsSectionId>('appearance');


  const sections: { id: SettingsSectionId; label: string; icon: React.ReactNode }[] = [
    { id: 'appearance', label: t.settingsSecAppearance, icon: <Palette className="w-4 h-4" /> },
    { id: 'engine', label: t.settingsSecEngine, icon: <Cpu className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141C24] dark:text-[#F5F1E8] tracking-tight">
          {t.settingsTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#4E5A67] dark:text-[#B8C0CC] max-w-2xl leading-relaxed">
          {t.settingsDesc}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <aside className="lg:col-span-3">
          <div className="relative overflow-x-auto pb-1 lg:pb-0 lg:overflow-visible">
            <nav
              aria-label="Settings categories"
              className="flex lg:flex-col gap-1"
            >
              {sections.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 min-h-[42px] rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                      active
                        ? 'bg-[#FCFBF7] dark:bg-[#181B20] border border-[#B8965A]/70 text-[#141C24] dark:text-[#F5F1E8]'
                        : 'border border-transparent text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] hover:bg-[#141C24]/5 dark:hover:bg-[#F5F1E8]/5'
                    }`}
                  >
                    <span className={active ? 'text-[#B8965A]' : ''}>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-r from-transparent to-[#141C24]/20 dark:to-[#F5F1E8]/20 pointer-events-none lg:hidden" />
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {section === 'appearance' && (
            <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] divide-y divide-[#141C24]/10 dark:divide-[#F5F1E8]/10">
              <div className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  {t.languageLabel}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['id', 'en', 'zh', 'ja'] as LangCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onChangeLang(code)}
                      className={`px-3 py-2.5 min-h-[42px] rounded-md border text-xs font-medium transition-colors text-left ${
                        lang === code
                          ? 'border-[#B8965A] bg-[#B8965A]/12 text-[#141C24] dark:text-[#F5F1E8] font-semibold'
                          : 'border-[#141C24]/12 dark:border-[#F5F1E8]/12 text-[#4E5A67] dark:text-[#B8C0CC] hover:border-[#B8965A]/60'
                      }`}
                    >
                      {LANG_FULL_NAMES[code]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  {t.themeModeLabel}
                </h2>
                <div className="inline-flex rounded-md border border-[#141C24]/14 dark:border-[#F5F1E8]/14 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onToggleDark(true)}
                    className={`px-4 py-2 min-h-[38px] text-xs font-medium transition-colors ${
                      isDark
                        ? 'bg-[#B8965A] text-[#141C24] font-semibold'
                        : 'text-[#4E5A67] dark:text-[#B8C0CC]'
                    }`}
                  >
                    {t.darkMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleDark(false)}
                    className={`px-4 py-2 min-h-[38px] text-xs font-medium transition-colors ${
                      !isDark
                        ? 'bg-[#B8965A] text-[#141C24] font-semibold'
                        : 'text-[#4E5A67] dark:text-[#B8C0CC]'
                    }`}
                  >
                    {t.lightMode}
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  {t.boardThemeLabel}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {BOARD_THEMES.map((id) => {
                    const pal = BOARD_PALETTES[id];
                    const active = boardTheme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeBoardTheme(id)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-md border text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#B8965A] bg-[#B8965A]/12 text-[#141C24] dark:text-[#F5F1E8] font-semibold'
                            : 'border-[#141C24]/12 dark:border-[#F5F1E8]/12 text-[#4E5A67] dark:text-[#B8C0CC] hover:border-[#B8965A]/60'
                        }`}
                      >
                        <span className="inline-flex w-6 h-4 rounded-xs overflow-hidden border border-black/20 shrink-0">
                          <span className="w-1/2 h-full" style={{ backgroundColor: pal.light }} />
                          <span className="w-1/2 h-full" style={{ backgroundColor: pal.dark }} />
                        </span>
                        <span>{t[PALETTE_LABEL_KEYS[id]]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  {t.boardPrefs}
                </h2>
                <div className="divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
                  {[
                    { label: t.soundEffectsLabel, checked: !muted, toggle: onToggleMuted },
                    { label: t.coordinates, checked: showCoords, toggle: onToggleCoords },
                    { label: t.evalBar, checked: showEvalBar, toggle: onToggleEvalBar },
                    { label: t.autoQueen, checked: autoQueen, toggle: onToggleAutoQueen },
                    { label: t.legalHints, checked: showLegalHints, toggle: onToggleLegalHints },
                  ].map((row) => (
                    <div key={row.label} className="py-2.5 flex items-center justify-between gap-4">
                      <span className="text-xs sm:text-sm text-[#4E5A67] dark:text-[#B8C0CC]">
                        {row.label}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={row.checked}
                        onClick={row.toggle}
                        className={`relative inline-flex w-12 h-6 items-center rounded-full transition-colors ${
                          row.checked
                            ? 'bg-[#B8965A]'
                            : 'bg-[#141C24]/10 dark:bg-[#F5F1E8]/10'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                            row.checked ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'engine' && (
            <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  {t.uciOptionsTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                  {t.customEngineConfig}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                      {t.navPlay} · {t.searchDepth}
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
                    onChange={(e) => onChangePlayDepth(Number(e.target.value))}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                      {t.navPlay} · {t.moveTime}
                    </span>
                    <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                      {customMovetimeMs === 0 ? t.noTimeLimit : formatMs(customMovetimeMs)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={15000}
                    step={100}
                    value={customMovetimeMs}
                    onChange={(e) => onChangePlayMovetime(Number(e.target.value))}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                      {t.navAnalyze} · {t.searchDepth}
                    </span>
                    <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                      {analyzeDepth === 0 ? t.unlimitedDepth : `Depth ${analyzeDepth}`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={1}
                    value={analyzeDepth}
                    onChange={(e) => onChangeAnalyzeDepth(Number(e.target.value))}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                      {t.navAnalyze} · {t.moveTime}
                    </span>
                    <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                      {analyzeMovetimeMs === 0 ? t.noTimeLimit : formatMs(analyzeMovetimeMs)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20000}
                    step={200}
                    value={analyzeMovetimeMs}
                    onChange={(e) => onChangeAnalyzeMovetime(Number(e.target.value))}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">{t.strength}</span>
                    <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                      {options.skillLevel === 20 ? t.fullStrength : `Lv ${options.skillLevel}/20`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    step={1}
                    value={options.skillLevel}
                    onChange={(e) => onUpdateOptions({ skillLevel: Number(e.target.value) })}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">{t.hashTable}</span>
                    <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                      {options.hashMb} MB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={128}
                    step={4}
                    value={options.hashMb}
                    onChange={(e) => onUpdateOptions({ hashMb: Number(e.target.value) })}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">{t.contemptLabel}</span>
                    <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                      {options.contempt} cp
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    step={5}
                    value={options.contempt}
                    onChange={(e) => onUpdateOptions({ contempt: Number(e.target.value) })}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <label className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#4E5A67] dark:text-[#B8C0CC]">{t.bookMaxPlies}</span>
                    <span className="font-mono tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                      {options.bookMaxPlies} plies
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    step={2}
                    value={options.bookMaxPlies}
                    onChange={(e) => onUpdateOptions({ bookMaxPlies: Number(e.target.value) })}
                    className="w-full accent-[#B8965A]"
                  />
                </label>

                <div className="flex items-center justify-between pt-2 sm:col-span-2">
                  <span className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                    {t.useOpeningBook}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={options.useBook}
                    onClick={() => onUpdateOptions({ useBook: !options.useBook })}
                    className={`relative inline-flex w-12 h-6 items-center rounded-full transition-colors ${
                      options.useBook ? 'bg-[#B8965A]' : 'bg-[#141C24]/10 dark:bg-[#F5F1E8]/10'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                        options.useBook ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
