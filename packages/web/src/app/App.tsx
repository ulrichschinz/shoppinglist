import { useState } from 'react';
import { DevicesSheet } from '../features/auth/DevicesSheet.js';
import { LoginScreen } from '../features/auth/LoginScreen.js';
import { List } from '../features/list/List.js';
import { useSession } from '../shared/api/hooks.js';
import { InstallHint } from '../shared/pwa/InstallHint.js';
import { PwaStatus } from '../shared/pwa/PwaStatus.js';

export function App() {
  const session = useSession();
  const [devicesOpen, setDevicesOpen] = useState(false);

  // Kurzer Leerlauf statt Login-Flackern, solange der Status unbekannt ist.
  if (session.isLoading) return null;
  // Nur ein ausdrückliches „nicht angemeldet" führt zum Login; ist der Status nicht
  // abrufbar (offline), bleibt die zuletzt gecachte Liste lesbar.
  if (session.data?.authenticated === false) return <LoginScreen />;

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 bg-bg/95 pt-safe backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-2xl font-bold">🛒 Einkaufsliste</h1>
          {session.data?.authRequired && (
            <button
              type="button"
              onClick={() => setDevicesOpen(true)}
              className="rounded-lg px-3 py-2 text-sm text-slate-400 active:bg-surface"
            >
              Geräte
            </button>
          )}
        </div>
        <PwaStatus />
        <InstallHint />
      </header>
      <List />
      {devicesOpen && <DevicesSheet onClose={() => setDevicesOpen(false)} />}
    </div>
  );
}
