import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CloudUpload,
  Cpu,
  Database,
  ExternalLink,
  FileText,
  LogIn,
  LogOut,
  Palette,
  RefreshCw,
} from 'lucide-react';
import { BOARD_PALETTES, type BoardTheme } from './ChessBoard';
import type {
  FirestoreChessGame,
  ParquetBatchRecord,
} from '../engine/firestoreGames';
import { HF_DATASET_REPO } from '../firebase';
import type { EngineOptions } from '../engine/types';
import { LANG_FULL_NAMES, type LangCode, type Translations } from '../i18n';

export type SettingsSectionId = 'appearance' | 'engine' | 'database';

interface SettingsViewProps {
  initialSection?: SettingsSectionId;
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
  user: User | null;
  firestoreGames: FirestoreChessGame[];
  parquetBatches: ParquetBatchRecord[];
  hfRepo?: string;
  parquetThreshold: number;
  compilingParquet: boolean;
  parquetFeedback: string | null;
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
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onChangeParquetThreshold: (count: number) => void;
  onCompileAndUploadNow: () => void;
  onOpenLegalPage: () => void;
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
  initialSection = 'appearance',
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
  user,
  firestoreGames,
  parquetBatches,
  hfRepo = HF_DATASET_REPO,
  parquetThreshold,
  compilingParquet,
  parquetFeedback,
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
  onSignInGoogle,
  onSignOut,
  onChangeParquetThreshold,
  onCompileAndUploadNow,
  onOpenLegalPage,
}) => {
  const [section, setSection] = useState<SettingsSectionId>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const pendingExportCount = firestoreGames.filter((g) => !g.exportedToHf).length;
  const exportedCount = firestoreGames.filter((g) => g.exportedToHf).length;

  const sections: { id: SettingsSectionId; label: string; icon: React.ReactNode }[] = [
    { id: 'appearance', label: t.settingsSecAppearance, icon: <Palette className="w-4 h-4" /> },
    { id: 'engine', label: t.settingsSecEngine, icon: <Cpu className="w-4 h-4" /> },
    { id: 'database', label: t.settingsSecDataset, icon: <Database className="w-4 h-4" /> },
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

          {section === 'database' && (
            <div className="space-y-6">
              {/* Account Card */}
              <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                    {t.dbAccountTitle}
                  </h2>
                  <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                    {user
                      ? user.displayName || user.email || t.dbSignedIn
                      : t.dbSignInHint}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {user ? (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#C83E2B] transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {t.dbSignOutBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignInGoogle}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      {t.dbSignInGoogleBtn}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onOpenLegalPage}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC] hover:border-[#B8965A] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {t.legalTabTerms}
                  </button>
                </div>
              </div>

              {/* Firestore + Parquet Auto-Compile Pipeline */}
              <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
                  <div>
                    <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                      {t.dbParquetTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                      {t.dbParquetDesc}
                    </p>
                  </div>
                  <a
                    href={`https://huggingface.co/datasets/${hfRepo}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B8965A] hover:underline whitespace-nowrap"
                  >
                    {hfRepo}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {user && (
                  <>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="border-r border-[#141C24]/10 dark:border-[#F5F1E8]/10 pr-3">
                        <div className="text-[11px] text-[#4E5A67] dark:text-[#B8C0CC]">
                          {t.datasetTotalCount}
                        </div>
                        <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                          {firestoreGames.length}
                        </div>
                      </div>
                      <div className="border-r border-[#141C24]/10 dark:border-[#F5F1E8]/10 pr-3">
                        <div className="text-[11px] text-[#4E5A67] dark:text-[#B8C0CC]">
                          {t.datasetQueuedCount}
                        </div>
                        <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#B8965A]">
                          {pendingExportCount} / {parquetThreshold}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#4E5A67] dark:text-[#B8C0CC]">
                          {t.datasetSyncedCount}
                        </div>
                        <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#16A34A]">
                          {exportedCount}
                        </div>
                      </div>
                    </div>

                    {/* Batch Threshold Selector */}
                    <div className="space-y-2 pt-2 border-t border-[#141C24]/8 dark:border-[#F5F1E8]/8">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#4E5A67] dark:text-[#B8C0CC]">
                          {t.dbThresholdLabel}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#141C24] dark:text-[#F5F1E8]">
                          {parquetThreshold}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {[10, 25, 50, 100].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => onChangeParquetThreshold(val)}
                            className={`px-3 py-1.5 rounded-sm font-mono text-xs tabular-nums border transition-colors ${
                              parquetThreshold === val
                                ? 'border-[#B8965A] bg-[#B8965A]/15 text-[#141C24] dark:text-[#F5F1E8] font-semibold'
                                : 'border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-[#4E5A67] dark:text-[#B8C0CC]'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                        <input
                          type="number"
                          min={5}
                          max={500}
                          value={parquetThreshold}
                          onChange={(e) => onChangeParquetThreshold(Number(e.target.value))}
                          className="w-20 min-h-[32px] px-2 rounded-sm border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#F5F1E8]/60 dark:bg-[#141C24] font-mono text-xs tabular-nums text-[#141C24] dark:text-[#F5F1E8]"
                        />
                      </div>
                    </div>

                    {parquetFeedback && (
                      <p className="text-xs text-[#B8965A]">{parquetFeedback}</p>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={compilingParquet || pendingExportCount === 0}
                        onClick={onCompileAndUploadNow}
                        className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] disabled:opacity-40 transition-colors"
                      >
                        {compilingParquet ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CloudUpload className="w-3.5 h-3.5" />
                        )}
                        {compilingParquet ? t.syncingNow : t.dbCompileNowBtn}
                      </button>
                    </div>

                    {parquetBatches.length > 0 && (
                      <div className="pt-3 border-t border-[#141C24]/8 dark:border-[#F5F1E8]/8 space-y-2">
                        <h4 className="text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                          {t.dbRecentBatches}
                        </h4>
                        <div className="divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
                          {parquetBatches.slice(0, 5).map((b) => (
                            <div
                              key={b.batchId}
                              className="py-2 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-mono text-[#141C24] dark:text-[#F5F1E8] truncate">
                                  {b.fileName}
                                </p>
                                <p className="text-[11px] text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums">
                                  {b.gameCount} games · {new Date(b.createdAtMs).toLocaleDateString()}
                                </p>
                              </div>
                              {b.commitUrl && (
                                <a
                                  href={b.commitUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-[#B8965A] hover:underline shrink-0 inline-flex items-center gap-1"
                                >
                                  HF
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
