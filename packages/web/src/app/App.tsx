import { List } from '../features/list/List.js';
import { InstallHint } from '../shared/pwa/InstallHint.js';
import { PwaStatus } from '../shared/pwa/PwaStatus.js';

export function App() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 bg-bg/95 pt-safe backdrop-blur">
        <h1 className="px-4 py-3 text-2xl font-bold">🛒 Einkaufsliste</h1>
        <PwaStatus />
        <InstallHint />
      </header>
      <List />
    </div>
  );
}
