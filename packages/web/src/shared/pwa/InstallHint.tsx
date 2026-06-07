import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'install-hint-dismissed';

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

/**
 * Installations-Hinweis:
 *  - Android/Chrome: nutzt das native beforeinstallprompt-Event.
 *  - iOS: zeigt die manuelle „Teilen → Zum Startbildschirm"-Anleitung (kein API).
 */
export function InstallHint() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === '1');

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (dismissed || isStandalone()) return null;

  const close = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  };

  if (deferred) {
    return (
      <div className="flex items-center justify-between gap-2 bg-slate-700 px-4 py-2">
        <span className="text-sm">App zum Startbildschirm hinzufügen?</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await deferred.prompt();
              close();
            }}
            className="rounded bg-accent px-3 py-1 text-sm font-medium text-slate-900"
          >
            Installieren
          </button>
          <button type="button" onClick={close} className="px-2 py-1 text-sm text-slate-300">
            ✕
          </button>
        </div>
      </div>
    );
  }

  if (isIos()) {
    return (
      <div className="flex items-center justify-between gap-2 bg-slate-700 px-4 py-2 text-sm">
        <span>
          Installieren: Teilen-Symbol&nbsp;
          <span aria-hidden>⬆️</span>&nbsp;→ „Zum Startbildschirm"
        </span>
        <button type="button" onClick={close} className="px-2 text-slate-300">
          ✕
        </button>
      </div>
    );
  }

  return null;
}
