import type { Category, Item } from '@shoppinglist/core';

interface ItemRowProps {
  item: Item;
  category: Category | undefined;
  onToggle: (item: Item) => void;
  onPickCategory: (item: Item) => void;
  onDelete: (item: Item) => void;
}

/**
 * Eine Listenzeile. Tap auf die ganze Zeile = abhaken (große Trefferfläche).
 * Tap auf das Kategorie-Chip = Kategorie ändern. Lang-Wisch entfällt im MVP;
 * stattdessen ein kleiner Lösch-Button.
 */
export function ItemRow({ item, category, onToggle, onPickCategory, onDelete }: ItemRowProps) {
  return (
    <li className="flex items-center gap-3 border-b border-slate-700/50">
      <button
        type="button"
        onClick={() => onToggle(item)}
        className="flex flex-1 items-center gap-3 py-4 text-left"
      >
        <span
          aria-hidden
          className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 ${
            item.inCart ? 'border-accent bg-accent text-slate-900' : 'border-slate-500'
          }`}
        >
          {item.inCart ? '✓' : ''}
        </span>
        <span className={`text-lg ${item.inCart ? 'text-slate-500 line-through' : ''}`}>
          {item.name}
          {item.quantity ? (
            <span className="ml-2 text-sm text-slate-400">{item.quantity}</span>
          ) : null}
        </span>
      </button>

      {!item.inCart && (
        <button
          type="button"
          onClick={() => onPickCategory(item)}
          aria-label="Kategorie ändern"
          className="rounded-full bg-slate-700/60 px-2 py-1 text-base"
        >
          {category?.emoji ?? '🛒'}
        </button>
      )}

      <button
        type="button"
        onClick={() => onDelete(item)}
        aria-label="Löschen"
        className="px-2 py-4 text-slate-500 active:text-red-400"
      >
        ✕
      </button>
    </li>
  );
}
