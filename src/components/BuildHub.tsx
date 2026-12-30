import React, { useState } from 'react';
import { Copy, Check, Smartphone, Monitor, Terminal } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { Translations } from '../i18n';

type TargetOs = 'android' | 'windows' | 'linux' | 'macos';

interface PlatformSpec {
  id: TargetOs;
  label: string;
  deliverables: string;
  rustTriple: string;
  steps: { title: string; command: string }[];
}

const PLATFORMS: PlatformSpec[] = [
  {
    id: 'android',
    label: 'Android',
    deliverables: 'Offline PWA + Capacitor APK/AAB + aarch64 Rust UCI binary',
    rustTriple: 'aarch64-linux-android',
    steps: [
      {
        title: '1. Install directly on Android right now (Zero build needed)',
        command:
          'Open this app in Chrome on Android -> Tap Install Local App -> Load your local .ly1 weights once (cached offline in IndexedDB).',
      },
      {
        title: '2. Build native Android APK using Capacitor (config pre-included)',
        command:
          'npm run build\nnpx @capacitor/cli add android\nnpx @capacitor/cli sync android\ncd android && ./gradlew assembleRelease',
      },
      {
        title: '3. Cross-compile native Rust Lingyun engine for ARM64 Android',
        command:
          'rustup target add aarch64-linux-android\ncargo build --manifest-path lingyun/Cargo.toml --release --target aarch64-linux-android',
      },
    ],
  },
  {
    id: 'windows',
    label: 'Windows',
    deliverables: 'Tauri v2 .msi / .exe installer + native lingyun.exe sidecar',
    rustTriple: 'x86_64-pc-windows-msvc',
    steps: [
      {
        title: '1. Compile Lingyun Rust UCI engine with AVX2 / native SIMD',
        command:
          'cd lingyun\n$env:RUSTFLAGS="-C target-cpu=native"\ncargo build --release --bin lingyun\ncopy target\\release\\lingyun.exe ..\\src-tauri\\binaries\\lingyun-x86_64-pc-windows-msvc.exe',
      },
      {
        title: '2. Bundle Windows desktop app (config ready in src-tauri/tauri.conf.json)',
        command: 'npm install -D @tauri-apps/cli\nnpx tauri build --bundles msi,nsis',
      },
    ],
  },
  {
    id: 'linux',
    label: 'Linux',
    deliverables: 'Tauri v2 .AppImage / .deb package + native lingyun ELF sidecar',
    rustTriple: 'x86_64-unknown-linux-gnu',
    steps: [
      {
        title: '1. Compile Lingyun Rust UCI engine for Linux x86_64 / ARM64',
        command:
          'cd lingyun\nRUSTFLAGS="-C target-cpu=native" cargo build --release --bin lingyun\nmkdir -p ../src-tauri/binaries\ncp target/release/lingyun ../src-tauri/binaries/lingyun-x86_64-unknown-linux-gnu',
      },
      {
        title: '2. Bundle Linux AppImage and Debian package',
        command: 'npm install -D @tauri-apps/cli\nnpx tauri build --bundles appimage,deb',
      },
    ],
  },
  {
    id: 'macos',
    label: 'macOS',
    deliverables: 'Tauri v2 .dmg / .app bundle (Apple Silicon NEON + Intel)',
    rustTriple: 'aarch64-apple-darwin',
    steps: [
      {
        title: '1. Compile Lingyun Rust UCI engine for Apple Silicon (NEON SIMD)',
        command:
          'cd lingyun\nRUSTFLAGS="-C target-cpu=native" cargo build --release --bin lingyun\nmkdir -p ../src-tauri/binaries\ncp target/release/lingyun ../src-tauri/binaries/lingyun-aarch64-apple-darwin',
      },
      {
        title: '2. Bundle macOS Universal .dmg installer',
        command: 'npm install -D @tauri-apps/cli\nnpx tauri build --bundles dmg',
      },
    ],
  },
];

interface BuildHubProps {
  t: Translations;
}

export const BuildHub: React.FC<BuildHubProps> = ({ t }) => {
  const [selectedOs, setSelectedOs] = useState<TargetOs>('android');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const active = PLATFORMS.find((p) => p.id === selectedOs) ?? PLATFORMS[0];

  const copyCommand = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard denial
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#141C24]/12 dark:border-[#F5F1E8]/12">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141C24] dark:text-[#F5F1E8] tracking-tight">
            {t.buildHubTitle}
          </h1>
          <p className="text-sm text-[#4E5A67] dark:text-[#B8C0CC] max-w-2xl leading-relaxed">
            {t.buildHubDesc}
          </p>
        </div>
        <PWAInstallButton
          installLabel={t.installLocalApp}
          installedLabel={t.installedLocally}
          closeLabel={t.close}
        />
      </div>

      {/* Platform Selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-md bg-[#141C24]/6 dark:bg-[#F5F1E8]/6 w-fit">
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedOs(p.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
              selectedOs === p.id
                ? 'bg-[#FCFBF7] dark:bg-[#181B20] text-[#141C24] dark:text-[#F5F1E8] shadow-xs'
                : 'text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8]'
            }`}
          >
            {p.id === 'android' ? (
              <Smartphone className="w-4 h-4" />
            ) : (
              <Monitor className="w-4 h-4" />
            )}
            {p.label}
          </button>
        ))}
      </div>

      {/* Active Target Details */}
      <div className="rounded-lg border border-[#141C24]/12 dark:border-[#F5F1E8]/12 bg-[#FCFBF7] dark:bg-[#181B20] p-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#141C24]/10 dark:border-[#F5F1E8]/10">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#141C24] dark:text-[#F5F1E8]">
              {active.label} · {t.buildPipeline}
            </h2>
            <p className="mt-1 text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
              {active.deliverables}
            </p>
          </div>
          <span className="font-mono text-xs text-[#B8965A]">{active.rustTriple}</span>
        </div>

        <div className="space-y-5">
          {active.steps.map((step, idx) => {
            const key = `${active.id}-${idx}`;
            return (
              <div key={key} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium text-[#141C24] dark:text-[#F5F1E8]">
                    {step.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      void copyCommand(key, step.command);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium text-[#4E5A67] dark:text-[#B8C0CC] hover:text-[#141C24] dark:hover:text-[#F5F1E8] hover:bg-[#141C24]/6 dark:hover:bg-[#F5F1E8]/8 transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedKey === key ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                        {t.copied}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        {t.copy}
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 rounded-md bg-[#11161C] text-[#DCE2EA] font-mono text-xs overflow-x-auto leading-relaxed">
                  {step.command}
                </pre>
              </div>
            );
          })}
        </div>
      </div>

      {/* Included Workspace Assets Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <div className="space-y-1.5 border-t border-[#141C24]/12 dark:border-[#F5F1E8]/12 pt-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
            <Terminal className="w-4 h-4 text-[#B8965A]" />
            Cloned Rust Engine
          </div>
          <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
            Full source tree from <span className="font-mono">fahzan1296/lingyun</span> sits in{' '}
            <span className="font-mono">lingyun/</span>, including LY-Net v1 SIMD kernels, UCI host,
            and <span className="font-mono">Perfect2023.bin</span> opening book.
          </p>
        </div>

        <div className="space-y-1.5 border-t border-[#141C24]/12 dark:border-[#F5F1E8]/12 pt-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
            <Monitor className="w-4 h-4 text-[#B8965A]" />
            Tauri v2 Desktop Sidecar
          </div>
          <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
            <span className="font-mono">src-tauri/tauri.conf.json</span> is pre-configured to bundle
            the native Rust <span className="font-mono">lingyun</span> binary alongside this UI for
            Windows, Linux, and macOS.
          </p>
        </div>

        <div className="space-y-1.5 border-t border-[#141C24]/12 dark:border-[#F5F1E8]/12 pt-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#141C24] dark:text-[#F5F1E8]">
            <Smartphone className="w-4 h-4 text-[#B8965A]" />
            Android Offline &amp; APK
          </div>
          <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
            Install immediately as a standalone offline PWA or package into a signed Android APK via{' '}
            <span className="font-mono">capacitor.config.ts</span> with IndexedDB{' '}
            <span className="font-mono">.ly1</span> caching.
          </p>
        </div>
      </div>
    </div>
  );
};
