import { useRef, useState } from 'react';

interface QuickAddSheetProps {
  onAdd: (name: string) => void;
  onClose: () => void;
}

/**
 * Schnell-Hinzufügen: Eingabefeld bleibt fokussiert, Enter fügt hinzu und lässt
 * das Sheet offen — so kann man mehrere Artikel hintereinander tippen.
 */
export function QuickAddSheet({ onAdd, onClose }: QuickAddSheetProps) {
  const [value, setValue] = useState('');
  const [added, setAdded] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  function submit() {
    const name = value.trim();
    if (!name) return;
    onAdd(name);
    setAdded((a) => [name, ...a].slice(0, 8));
    setValue('');
    inputRef.current?.focus();
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-black/50" onClick={onClose}>
      <div className="rounded-t-2xl bg-surface p-4 pb-safe" onClick={(e) => e.stopPropagation()}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex gap-2"
        >
          {/* autoFocus ist hier gewollt: das Sheet öffnet sich genau zum Eintippen. */}
          <input
            ref={inputRef}
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Artikel hinzufügen…"
            enterKeyHint="done"
            className="min-h-[44px] flex-1 rounded-xl bg-slate-700/60 px-4 text-lg outline-none placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-accent px-5 text-lg font-semibold text-slate-900 active:scale-95"
          >
            +
          </button>
        </form>

        {added.length > 0 && (
          <p className="mt-3 text-sm text-slate-400">
            Hinzugefügt: <span className="text-slate-200">{added.join(', ')}</span>
          </p>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full py-2 text-center text-sm text-slate-400"
        >
          Fertig
        </button>
      </div>
    </div>
  );
}
