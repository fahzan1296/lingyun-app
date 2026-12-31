import React from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center bg-[#F5F1E8] dark:bg-[#141C24] text-[#141C24] dark:text-[#F5F1E8] p-6">
          <div className="max-w-md rounded-lg border border-[#141C24]/15 dark:border-[#F5F1E8]/15 bg-[#FCFBF7] dark:bg-[#181B20] p-6 space-y-3">
            <h1 className="font-display text-lg font-semibold">Terjadi Kendala Aplikasi</h1>
            <p className="text-xs text-[#4E5A67] dark:text-[#B8C0CC] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md bg-[#B8965A] text-[#141C24] text-xs font-semibold"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Service workers can serve stale assets inside the Android WebView.
if ('serviceWorker' in navigator) {
  if (Capacitor.isNativePlatform()) {
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => void r.unregister()));
  } else {
    registerSW({ immediate: true });
  }
}
createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);