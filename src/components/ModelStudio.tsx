import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  HardDrive,
  Link2,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  fetchSingleModelWithProgress,
  LINGYUN_MODEL_CATALOG,
  type CatalogModelId,
  type ModelFetchProgress,
} from '../engine/modelCatalog';
import {
  BUILTIN_PESTO_ID,
  type CachedModelSummary,
  type ModelSourceKind,
} from '../engine/modelStore';
import type { Ly1Metadata } from '../engine/types';
import type { Translations } from '../i18n';

interface ModelStudioProps {
  modelMeta: Ly1Metadata | null;
  modelError: string | null;
  bookEntries: number;
  cachedModels: CachedModelSummary[];
  activeModelId: string;
  uciLog: string[];
  t: Translations;
  onLoadModelFile: (
    fileName: string,
    buffer: ArrayBuffer,
    meta?: { source?: ModelSourceKind; catalogId?: string; sourceUrl?: string }
  ) => Promise<void> | void;
  onActivateCachedModel: (id: string) => void;
  onDeleteCachedModel: (id: string) => void;
  onSelectBuiltInPesto: () => void;
  onSendUci: (command: string) => void;
  onClearUciLog: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${bytes} B`;
}

export const ModelStudio: React.FC<ModelStudioProps> = ({
  modelMeta,
  modelError,
  cachedModels,
  activeModelId,
  uciLog,
  t,
  onLoadModelFile,
  onActivateCachedModel,
  onDeleteCachedModel,
  onSelectBuiltInPesto,
  onSendUci,
  onClearUciLog,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [dragging, setDragging] = useState(false);
  const [uciInput, setUciInput] = useState('');
  const [showUciConsole, setShowUciConsole] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [fetchProgress, setFetchProgress] = useState<ModelFetchProgress | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const totalCacheBytes = useMemo(
    () => cachedModels.reduce((acc, item) => acc + item.sizeBytes, 0),
    [cachedModels]
  );

  const findCachedForCatalog = (catalogId: CatalogModelId): CachedModelSummary | undefined =>
    cachedModels.find((m) => m.catalogId === catalogId);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setFetchError(null);
    const buffer = await file.arrayBuffer();
    const isFlagship =
      file.name.toLowerCase().includes('lingyun') || buffer.byteLength === 37_776_480;
    await onLoadModelFile(file.name, buffer, {
      source: 'local-file',
      catalogId: isFlagship ? 'hm16-h1536' : undefined,
    });
  };

  const handleCancelDownload = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setDownloadingId(null);
    setFetchProgress(null);
  };

  const handleFetchSingleUrl = async (url: string, tagId: string, catalogId?: string) => {
    if (!url.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFetchError(null);
    setDownloadingId(tagId);
    setFetchProgress({ loadedBytes: 0, totalBytes: null, percent: 0 });

    try {
      const { fileName, buffer } = await fetchSingleModelWithProgress(
        url,
        (prog) => setFetchProgress(prog),
        controller.signal
      );
      await onLoadModelFile(fileName, buffer, {
        source: 'remote-url',
        catalogId,
        sourceUrl: url.trim(),
      });
      if (tagId === 'custom-url') setCustomUrl('');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setFetchError(err instanceof Error ? err.message : 'Failed to fetch .ly1 model.');
      }
    } finally {
      abortRef.current = null;
      setDownloadingId(null);
      setFetchProgress(null);
    }
  };

  const submitUci = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = uciInput.trim();
    if (!trimmed) return;
    onSendUci(trimmed);
    setUciInput('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141C24] dark:text-[#F5F1E8] tracking-tight">
          {t.modelStudioTitle}
        </h1>
        <p className="mt-1.5 text-sm text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
          {t.modelStudioDesc}
        </p>
      </div>

      {/* Selective Model Picker (Built-in PeSTO or Flagship .ly1 from GitHub Releases) */}
      <section className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
          <h2 className="font-display text-lg font-semibold text-[#141C24] dark:text-[#F5F1E8]">
            {t.selectivePickerTitle}
          </h2>
          <p className="mt-1 text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
            {t.selectivePickerDesc}
          </p>
        </div>

        <div className="divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
          {LINGYUN_MODEL_CATALOG.map((profile) => {
            const cachedMatch =
              profile.id === BUILTIN_PESTO_ID ? undefined : findCachedForCatalog(profile.id);
            const isActive =
              profile.id === BUILTIN_PESTO_ID
                ? activeModelId === BUILTIN_PESTO_ID && !modelMeta
                : Boolean(cachedMatch && activeModelId === cachedMatch.id);
            const isThisDownloading = downloadingId === profile.id;

            return (
              <div key={profile.id} className="px-5 py-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                        {profile.name}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#B8965A]">
                        {profile.sizeLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
                      {profile.targetDevices}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isActive ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#16A34A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.activeNow}
                      </span>
                    ) : profile.id === BUILTIN_PESTO_ID ? (
                      <button
                        type="button"
                        onClick={onSelectBuiltInPesto}
                        className="px-3.5 py-2 min-h-[38px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors whitespace-nowrap"
                      >
                        {t.activateModel}
                      </button>
                    ) : cachedMatch ? (
                      <button
                        type="button"
                        onClick={() => onActivateCachedModel(cachedMatch.id)}
                        className="px-3.5 py-2 min-h-[38px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap"
                      >
                        {t.activateModel}
                      </button>
                    ) : isThisDownloading ? (
                      <button
                        type="button"
                        onClick={handleCancelDownload}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#C83E2B]/40 text-xs font-semibold text-[#C83E2B] hover:bg-[#C83E2B]/10 transition-colors whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" />
                        {t.cancelDownload}
                      </button>
                    ) : (
                      <>
                        <a
                          href={profile.releasePageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          GitHub {t.openReleasePage}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors whitespace-nowrap"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {t.selectLy1Btn}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isThisDownloading && fetchProgress && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between font-mono text-[11px] text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums">
                      <span>{t.downloading}...</span>
                      <span>
                        {formatBytes(fetchProgress.loadedBytes)}
                        {fetchProgress.totalBytes ? ` / ${formatBytes(fetchProgress.totalBytes)}` : ''}
                        {fetchProgress.percent !== null ? ` (${fetchProgress.percent}%)` : ''}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#141C24]/10 dark:bg-[#F5F1E8]/10 overflow-hidden">
                      <div
                        className="h-full bg-[#B8965A] transition-all duration-150"
                        style={{ width: `${fetchProgress.percent ?? 35}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Drag & Drop Local .ly1 Loader */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          void handleFile(file);
        }}
        className={`rounded-lg border border-dashed p-5 transition-colors ${
          dragging
            ? 'border-[#B8965A] bg-[#B8965A]/10'
            : 'border-[#141C24]/25 dark:border-[#F5F1E8]/20 bg-[#FCFBF7] dark:bg-[#181B20]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".ly1,application/octet-stream"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
              {t.dropLy1Title}
            </p>
            <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.dropLy1Sub}</p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            {t.selectLy1Btn}
          </button>
        </div>
      </div>

      {/* Fetch One Specific .ly1 via Direct URL */}
      <section className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[#B8965A]" />
          <h2 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
            {t.fetchByUrlTitle}
          </h2>
        </div>
        <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.fetchByUrlDesc}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleFetchSingleUrl(customUrl, 'custom-url');
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="url"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder={t.fetchByUrlPlaceholder}
            className="flex-1 min-h-[42px] px-3 rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#F5F1E8]/60 dark:bg-[#141C24] font-mono text-xs text-[#141C24] dark:text-[#F5F1E8] placeholder:text-[#4E5A67] dark:placeholder:text-[#7D8998] focus:outline-none focus:border-[#B8965A]"
          />
          {downloadingId === 'custom-url' ? (
            <button
              type="button"
              onClick={handleCancelDownload}
              className="px-4 min-h-[42px] rounded-md border border-[#C83E2B]/40 text-xs font-semibold text-[#C83E2B] whitespace-nowrap shrink-0"
            >
              {t.cancelDownload}
            </button>
          ) : (
            <button
              type="submit"
              disabled={!customUrl.trim() || downloadingId !== null}
              className="px-4 min-h-[42px] rounded-md bg-[#141C24] dark:bg-[#F5F1E8] text-[#F5F1E8] dark:text-[#141C24] text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
            >
              {t.fetchBtn}
            </button>
          )}
        </form>
      </section>

      {/* Error notice */}
      {(modelError || fetchError) && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[#C83E2B]/40 bg-[#C83E2B]/8 px-4 py-3 text-xs text-[#C83E2B] leading-relaxed"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{fetchError || modelError}</span>
        </div>
      )}

      {/* Local Offline Model Cache Manager */}
      <section className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#B8965A]" />
            <h2 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
              {t.cachedLibraryTitle}
            </h2>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#4E5A67] dark:text-[#B8C0CC]">
            {formatBytes(totalCacheBytes)}
          </span>
        </div>

        {cachedModels.length === 0 ? (
          <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] py-1">{t.cachedLibraryEmpty}</p>
        ) : (
          <div className="divide-y divide-[#141C24]/8 dark:divide-[#F5F1E8]/8">
            {cachedModels.map((item) => {
              const isActive = activeModelId === item.id;
              return (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#141C24] dark:text-[#F5F1E8] truncate">
                      {item.fileName}
                    </p>
                    <p className="font-mono text-[11px] text-[#4E5A67] dark:text-[#B8C0CC] tabular-nums truncate">
                      {formatBytes(item.sizeBytes)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isActive ? (
                      <span className="font-mono text-[11px] font-semibold text-[#16A34A]">
                        {t.activeNow}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onActivateCachedModel(item.id)}
                        className="px-2.5 py-1.5 rounded-sm border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] font-medium transition-colors"
                      >
                        {t.switchActive}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteCachedModel(item.id)}
                      className="p-1.5 rounded-sm text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#C83E2B] transition-colors"
                      title={t.removeFromCache}
                      aria-label={t.removeFromCache}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Collapsible Advanced UCI Console (Hidden by default to keep UI clean) */}
      <section className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowUciConsole((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-[#141C24]/3 dark:hover:bg-[#F5F1E8]/3 transition-colors"
        >
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#4E5A67] dark:text-[#B8C0CC]">
            <Terminal className="w-4 h-4 text-[#B8965A]" />
            {t.uciConsoleTitle}
          </span>
          {showUciConsole ? (
            <ChevronUp className="w-4 h-4 text-[#4E5A67] dark:text-[#B8C0CC]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#4E5A67] dark:text-[#B8C0CC]" />
          )}
        </button>

        {showUciConsole && (
          <div className="border-t border-[#141C24]/10 dark:border-[#F5F1E8]/10">
            <div className="px-4 py-2.5 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex flex-wrap gap-1.5">
                {['uci', 'isready', 'eval', 'd', 'go depth 4', 'bench 3'].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => onSendUci(cmd)}
                    className="px-2.5 py-1 rounded-sm bg-[#141C24]/6 dark:bg-[#F5F1E8]/8 hover:bg-[#B8965A]/20 font-mono text-xs text-[#141C24] dark:text-[#F5F1E8] transition-colors whitespace-nowrap"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onClearUciLog}
                className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]"
              >
                {t.clear}
              </button>
            </div>

            <div className="p-4 overflow-y-auto font-mono text-xs leading-relaxed bg-[#11161C] text-[#DCE2EA] space-y-1 max-h-64">
              {uciLog.length === 0 ? (
                <p className="text-[#8592A2]">{t.uciEmptyHint}</p>
              ) : (
                uciLog.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith('> ')
                        ? 'text-[#B8965A] font-semibold pt-1'
                        : line.startsWith('bestmove')
                          ? 'text-[#4ADE80]'
                          : 'text-[#DCE2EA] whitespace-pre-wrap break-all'
                    }
                  >
                    {line}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={submitUci}
              className="p-3 border-t border-[#141C24]/10 dark:border-[#F5F1E8]/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={uciInput}
                onChange={(e) => setUciInput(e.target.value)}
                placeholder={t.uciPlaceholder}
                className="flex-1 min-h-[40px] px-3 rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#F5F1E8]/60 dark:bg-[#141C24] font-mono text-xs text-[#141C24] dark:text-[#F5F1E8] placeholder:text-[#4E5A67] dark:placeholder:text-[#7D8998] focus:outline-none focus:border-[#B8965A]"
              />
              <button
                type="submit"
                className="px-4 min-h-[40px] rounded-md bg-[#141C24] dark:bg-[#F5F1E8] text-[#F5F1E8] dark:text-[#141C24] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {t.send}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
};
