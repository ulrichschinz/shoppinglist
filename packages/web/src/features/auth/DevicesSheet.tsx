import { useDevices, useRemoveDevice } from '../../shared/api/hooks.js';
import { deviceLabel } from './deviceLabel.js';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Bottom-Sheet: angemeldete Geräte ansehen und einzeln abmelden. */
export function DevicesSheet({ onClose }: { onClose: () => void }) {
  const devices = useDevices();
  const remove = useRemoveDevice();

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-black/50" onClick={onClose}>
      <div
        className="max-h-[70vh] overflow-y-auto rounded-t-2xl bg-surface p-4 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-center text-sm uppercase tracking-wide text-slate-400">
          Angemeldete Geräte
        </h2>
        {devices.isLoading && <p className="py-4 text-center text-slate-500">Lade…</p>}
        {devices.isError && (
          <p className="py-4 text-center text-slate-500">Geräte konnten nicht geladen werden.</p>
        )}
        <ul className="flex flex-col gap-2">
          {devices.data?.map((device) => (
            <li
              key={device.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-slate-700/50 px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {deviceLabel(device.userAgent)}
                  {device.current && <span className="ml-2 text-xs text-accent">dieses Gerät</span>}
                </p>
                <p className="text-xs text-slate-400">
                  angemeldet {formatDate(device.createdAt)} · zuletzt aktiv{' '}
                  {formatDate(device.lastSeenAt)}
                </p>
              </div>
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => remove.mutate(device)}
                className="shrink-0 rounded-lg bg-slate-600 px-3 py-2 text-sm active:bg-slate-500 disabled:opacity-50"
              >
                Abmelden
              </button>
            </li>
          ))}
        </ul>
        {remove.isError && (
          <p role="alert" className="mt-3 text-center text-sm text-red-400">
            Abmelden fehlgeschlagen.
          </p>
        )}
      </div>
    </div>
  );
}
