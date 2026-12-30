import React, { useState } from 'react';
import { Download, WifiOff, Check } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  installLabel?: string;
  installedLabel?: string;
  closeLabel?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  installLabel = 'Install Local App',
  installedLabel = 'Installed locally',
  closeLabel = 'Close',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A] whitespace-nowrap shrink-0">
        <Check className="w-3.5 h-3.5" />
        {installedLabel}
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`inline-flex items-center justify-center gap-2 rounded-md bg-[#B8965A] text-[#141C24] font-semibold hover:bg-[#c7a568] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-1.5 text-xs min-h-[36px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        {installLabel}
      </button>
    );
  }

  if (isIOS || !compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-md border border-[#141C24]/20 dark:border-[#F5F1E8]/20 text-[#141C24] dark:text-[#F5F1E8] hover:border-[#B8965A] transition-colors font-medium whitespace-nowrap shrink-0 ${
            compact ? 'px-3 py-1.5 text-xs min-h-[36px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
          }`}
        >
          <Download className="w-4 h-4 shrink-0" />
          {isIOS ? 'Install on iOS' : installLabel}
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-lg border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#FCFBF7] dark:bg-[#181B20] p-6 shadow-xl">
              <h3 className="font-display text-xl font-semibold text-[#141C24] dark:text-[#F5F1E8]">
                {installLabel}
              </h3>
              <p className="mt-2 text-sm text-[#4E5A67] dark:text-[#B8C0CC] leading-relaxed">
                {isIOS
                  ? 'Tap Share in Safari, then choose Add to Home Screen to launch Lingyun fullscreen with offline local engine support.'
                  : 'Use your browser address bar install icon (Chrome, Edge, or Brave on Android, Windows, Linux, or macOS) to install Lingyun as a standalone offline application.'}
              </p>
              <div className="mt-4 pt-3 border-t border-[#141C24]/10 dark:border-[#F5F1E8]/10 text-xs text-[#4E5A67] dark:text-[#B8C0CC] space-y-1.5">
                <p>Android Chrome: Menu (⋮) → Install app / Add to Home screen</p>
                <p>Windows / Linux / macOS: Address bar Install icon → Install</p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-md bg-[#141C24] dark:bg-[#F5F1E8] text-[#F5F1E8] dark:text-[#141C24] text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                {closeLabel}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

interface OfflineIndicatorProps {
  label?: string;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  label = 'Offline mode — Local engine & cached book active',
}) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-18 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-md border border-[#B8965A]/40 bg-[#181B20] px-3 py-2 text-xs font-medium text-[#F5F1E8] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#B8965A]" />
      <span>{label}</span>
    </div>
  );
};
