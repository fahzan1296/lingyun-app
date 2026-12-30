import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileText,
  GitPullRequest,
  Heart,
  Mail,
  MessageSquare,
  Scale,
  Share2,
  Star,
  Swords,
} from 'lucide-react';
import { HF_DATASET_REPO } from '../firebase';
import type { Ly1Metadata } from '../engine/types';
import type { LangCode, Translations } from '../i18n';

export type SupportTabId = 'support' | 'legal';

interface SupportHubProps {
  initialSubTab?: SupportTabId;
  lang: LangCode;
  t: Translations;
  modelMeta: Ly1Metadata | null;
  hfRepo?: string;
}

const AUTHOR_EMAIL = 'fahzandewantara323@gmail.com';
const REPO_URL = 'https://github.com/fahzan1296/lingyun';
const RELEASES_URL = 'https://github.com/fahzan1296/lingyun/releases';
const DOCS_URL = 'https://fahzan1296.github.io/lingyun/';
const LICHESS_BOT_URL = 'https://lichess.org/@/LingyunChess';
const ISSUES_URL = 'https://github.com/fahzan1296/lingyun/issues/new';
const CONTRIBUTING_URL = 'https://github.com/fahzan1296/lingyun/blob/main/CONTRIBUTING.md';

const BIBTEX_CITATION = `@software{lingyun2026,
  author  = {Dewantara, Fahzan},
  title   = {Lingyun: Chess Engine with LY-Net v1 Evaluation},
  year    = {2026},
  license = {Apache-2.0},
  url     = {https://github.com/fahzan1296/lingyun}
}`;

export const SupportHub: React.FC<SupportHubProps> = ({
  initialSubTab = 'support',
  lang,
  t,
  modelMeta,
  hfRepo = HF_DATASET_REPO,
}) => {
  const HF_DATASET_URL = `https://huggingface.co/datasets/${hfRepo}`;
  const [subTab, setSubTab] = useState<SupportTabId>(initialSubTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const shareBlurb = `Lingyun — mesin catur open-source karya Fahzan Dewantara yang dapat dimainkan langsung secara lokal.\nGitHub: ${REPO_URL}\nLichess Bot: ${LICHESS_BOT_URL}`;
  const activeModelName = modelMeta ? modelMeta.fileName : 'Bawaan';

  const bugReportTemplate = `### Ringkasan Masalah
<!-- Jelaskan masalah yang ditemukan -->

### Informasi
- Model: ${activeModelName}

### Langkah Reproduksi
1. 
2. `;

  const featureProposalTemplate = `### Usulan Fitur
<!-- Jelaskan fitur yang diharapkan -->

### Manfaat
- `;

  const isId = lang === 'id';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#141C24]/12 dark:border-[#F5F1E8]/12 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141C24] dark:text-[#F5F1E8] tracking-tight">
            {t.supportHubTitle}
          </h1>
          <p className="mt-1.5 text-sm text-[#4E5A67] dark:text-[#B8C0CC] max-w-2xl leading-relaxed">
            {t.supportHubDesc}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#141C24]/6 dark:bg-[#F5F1E8]/6 shrink-0 self-start md:self-auto">
          {(
            [
              { id: 'support', label: t.navSupport, icon: <Heart className="w-3.5 h-3.5" /> },
              { id: 'legal', label: t.legalTabTerms, icon: <Scale className="w-3.5 h-3.5" /> },
            ] as { id: SupportTabId; label: string; icon: React.ReactNode }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-sm text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === item.id
                  ? 'bg-[#FCFBF7] dark:bg-[#181B20] text-[#141C24] dark:text-[#F5F1E8] shadow-xs'
                  : 'text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'support' && (
        <div className="space-y-6">
          <section className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#B8965A]">{t.authorCardTitle}</p>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  Fahzan Dewantara
                </h2>
                <p className="text-xs sm:text-sm text-[#4E5A67] dark:text-[#B8C0CC]">
                  {t.authorRole}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText('email', AUTHOR_EMAIL)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap"
                >
                  {copiedId === 'email' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  {copiedId === 'email' ? t.emailCopied : AUTHOR_EMAIL}
                </button>

                {[
                  { label: 'GitHub', href: REPO_URL },
                  { label: 'GitHub Releases', href: RELEASES_URL },
                  { label: 'Dataset HF', href: HF_DATASET_URL },
                  { label: 'Docs', href: DOCS_URL },
                  { label: '@LingyunChess', href: LICHESS_BOT_URL },
                ].map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors whitespace-nowrap"
                  >
                    {link.label}
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                ))}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <article className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#B8965A]">
                  <Star className="w-4 h-4" />
                  <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                    {t.starGithubTitle}
                  </h3>
                </div>
                <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
                  {t.starGithubDesc}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors"
                >
                  {t.starGithubBtn}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={CONTRIBUTING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#B8965A] transition-colors"
                >
                  <GitPullRequest className="w-3.5 h-3.5" />
                  {isId ? 'Panduan Penyumbang' : 'Contributor Guide'}
                </a>
              </div>
            </article>

            <article className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#B8965A]">
                  <Swords className="w-4 h-4" />
                  <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                    {t.lichessBotTitle}
                  </h3>
                </div>
                <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
                  {t.lichessBotDesc}
                </p>
              </div>
              <a
                href={LICHESS_BOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors self-start"
              >
                {t.lichessBotBtn}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </article>

            <article className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#B8965A]">
                  <Share2 className="w-4 h-4" />
                  <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                    {t.shareLingyunTitle}
                  </h3>
                </div>
                <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
                  {t.shareLingyunDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyText('share', shareBlurb)}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-semibold text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors self-start"
              >
                {copiedId === 'share' ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === 'share' ? t.copied : t.copyShareTemplate}
              </button>
            </article>

            <article className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#B8965A]">
                  <MessageSquare className="w-4 h-4" />
                  <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                    {t.issueTemplateTitle}
                  </h3>
                </div>
                <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
                  {t.issueTemplateDesc}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText('bug', bugReportTemplate)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors"
                >
                  {copiedId === 'bug' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === 'bug' ? t.copied : t.copyBugTemplate}
                </button>
                <button
                  type="button"
                  onClick={() => void copyText('feature', featureProposalTemplate)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#141C24]/18 dark:border-[#F5F1E8]/18 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors"
                >
                  {copiedId === 'feature' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === 'feature' ? t.copied : t.copyFeatureTemplate}
                </button>
                <a
                  href={ISSUES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#B8965A]"
                >
                  GitHub Issues
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </article>
          </div>

          <section className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-[#B8965A]">
                <BookOpen className="w-4 h-4" />
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  {t.citeProjectTitle}
                </h3>
              </div>
              <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC]">{t.citeProjectDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => void copyText('cite', BIBTEX_CITATION)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md border border-[#141C24]/15 dark:border-[#F5F1E8]/15 text-xs font-medium text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] whitespace-nowrap"
            >
              {copiedId === 'cite' ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedId === 'cite' ? t.copied : 'Salin BibTeX'}
            </button>
          </section>
        </div>
      )}

      {subTab === 'legal' && (
        <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
            <FileText className="w-5 h-5 text-[#B8965A]" />
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#141C24] dark:text-[#F5F1E8]">
              {t.termsTitle}
            </h2>
          </div>

          {isId ? (
            <div className="space-y-5 text-sm text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed max-w-3xl">
              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  1. Penggunaan Aplikasi
                </h3>
                <p>
                  Lingyun adalah aplikasi catur open-source yang menjalankan mesin dan model secara
                  langsung di perangkat Anda di bawah lisensi Apache-2.0.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  2. Penyimpanan Pertandingan di Database
                </h3>
                <p>
                  Saat Anda masuk dengan akun Google, arsip pertandingan Anda disimpan di database
                  aplikasi agar dapat diakses ulang di berbagai perangkat. Tanpa masuk akun, arsip
                  tetap tersimpan di perangkat Anda saja.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  3. Sumber Model &amp; Dataset Resmi
                </h3>
                <p>
                  Model resmi Lingyun (varian Flagship) tersedia melalui{' '}
                  <strong>GitHub Releases</strong> (<code>fahzan1296/lingyun/releases</code>), dan
                  arsip batch dataset resmi dipelihara di{' '}
                  <code>{hfRepo}</code>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  4. Hak Cipta &amp; Kontak
                </h3>
                <p>
                  &copy; 2026 Fahzan Dewantara (Lisensi Apache-2.0). Kontak:{' '}
                  <code>{AUTHOR_EMAIL}</code>.
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-5 text-sm text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed max-w-3xl">
              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  1. Application Usage
                </h3>
                <p>
                  Lingyun is an open-source chess application running its engine and models directly
                  on your device under the Apache-2.0 license.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  2. Game Storage in Database
                </h3>
                <p>
                  When signed in with Google, your saved games are stored in the application
                  database for cross-device access. Without signing in, saved games remain stored on
                  your device.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  3. Official Model &amp; Dataset Sources
                </h3>
                <p>
                  Official Lingyun weights (Flagship model) are distributed via{' '}
                  <strong>GitHub Releases</strong> (<code>fahzan1296/lingyun/releases</code>), and
                  compiled Parquet batches are maintained at <code>{hfRepo}</code>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                  4. Copyright &amp; Contact
                </h3>
                <p>
                  &copy; 2026 Fahzan Dewantara (Apache-2.0 License). Contact:{' '}
                  <code>{AUTHOR_EMAIL}</code>.
                </p>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
