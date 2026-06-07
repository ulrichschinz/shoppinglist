import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Zeigt zwei Hinweise an:
 *  - "Neue Version verfügbar → neu laden" (verhindert die Stale-Cache-Falle)
 *  - Offline-Indikator, wenn keine Verbindung besteht
 */
export function PwaStatus() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  return (
    <>
      {offline && (
        <div className="bg-amber-600/90 py-1 text-center text-sm text-slate-900">
          Offline – zeige letzten Stand
        </div>
      )}
      {needRefresh && (
        <div className="flex items-center justify-between gap-2 bg-accent px-4 py-2 text-slate-900">
          <span className="text-sm font-medium">Neue Version verfügbar</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="rounded bg-slate-900 px-3 py-1 text-sm text-white"
            >
              Neu laden
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="px-2 py-1 text-sm"
            >
              Später
            </button>
          </div>
        </div>
      )}
    </>
  );
}
