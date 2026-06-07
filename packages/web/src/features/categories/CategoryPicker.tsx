import type { Category } from '@shoppinglist/core';

interface CategoryPickerProps {
  categories: Category[];
  onPick: (categoryId: string) => void;
  onClose: () => void;
}

/** Bottom-Sheet zur manuellen Kategorie-Auswahl (1 Tap). */
export function CategoryPicker({ categories, onPick, onClose }: CategoryPickerProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end bg-black/50" onClick={onClose}>
      <div
        className="max-h-[70vh] overflow-y-auto rounded-t-2xl bg-surface p-4 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-3 text-center text-sm uppercase tracking-wide text-slate-400">
          Kategorie wählen
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(c.id)}
              className="flex flex-col items-center gap-1 rounded-xl bg-slate-700/50 py-3 active:bg-slate-600"
            >
              <span className="text-2xl">{c.emoji}</span>
              <span className="text-xs text-slate-300">{c.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
