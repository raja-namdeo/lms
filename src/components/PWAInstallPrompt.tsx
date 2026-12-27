import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BrandEmblem } from './BrandEmblem';

const SESSION_KEY = 'tc_pwa_dismissed_session';

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    if (standalone) return;
    if (sessionStorage.getItem(SESSION_KEY) === '1') return;

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    const timer = setTimeout(() => {
      if (sessionStorage.getItem(SESSION_KEY) !== '1') setVisible(true);
    }, 3000);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      clearTimeout(timer);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    sessionStorage.setItem(SESSION_KEY, '1');
    setVisible(false);
  };

  // Single-click install: native PWA install when available, otherwise instant one-click app shortcut download
  const handleOneClickDownload = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice.catch(() => {});
      setDeferredPrompt(null);
      dismiss();
      return;
    }
    const url = window.location.origin;
    const isMac = /Macintosh|iPad|iPhone/.test(navigator.userAgent || '');
    const content = isMac
      ? `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>URL</key><string>${url}</string></dict></plist>`
      : `[InternetShortcut]\nURL=${url}\nIconIndex=0\n`;
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = isMac ? 'Toppercompass.webloc' : 'Toppercompass.url';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 400);
    dismiss();
  };

  return (
    <div className="tc-no-print fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-xs z-[55]">
      <div className="tc-surface border tc-border rounded-2xl shadow-2xl p-3.5 flex items-center gap-3">
        <BrandEmblem size={36} className="shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-serif font-bold text-sm tc-ink leading-tight truncate">Toppercompass App</div>
          <div className="text-[11px] tc-muted truncate">Offline-ready · Prepare · Practice · Perform.</div>
        </div>
        <button
          type="button"
          onClick={handleOneClickDownload}
          className="shrink-0 px-3 py-2 rounded-xl bg-[#0b2545] hover:bg-[#133256] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
        >
          <Download className="w-3.5 h-3.5" /> Install
        </button>
        <button type="button" onClick={dismiss} aria-label="Close" className="p-1 rounded tc-muted hover:tc-ink shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
