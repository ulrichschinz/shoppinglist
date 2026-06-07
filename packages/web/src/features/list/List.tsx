import { useMemo, useState } from 'react';
import type { Item } from '@shoppinglist/core';
import {
  useAddItem,
  useCategories,
  useDeleteItem,
  useItems,
  usePatchItem,
} from '../../shared/api/hooks.js';
import { Fab } from '../../shared/ui/Fab.js';
import { QuickAddSheet } from '../add/QuickAddSheet.js';
import { CategoryPicker } from '../categories/CategoryPicker.js';
import { ItemRow } from './ItemRow.js';
import { groupItems } from './grouping.js';

export function List() {
  const itemsQuery = useItems();
  const categoriesQuery = useCategories();
  const addItem = useAddItem();
  const patchItem = usePatchItem();
  const deleteItem = useDeleteItem();

  const [addOpen, setAddOpen] = useState(false);
  const [picking, setPicking] = useState<Item | null>(null);

  const categories = categoriesQuery.data ?? [];
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const { groups, inCart } = useMemo(
    () => groupItems(itemsQuery.data ?? [], categories),
    [itemsQuery.data, categories],
  );

  const empty = !itemsQuery.isLoading && groups.length === 0 && inCart.length === 0;

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <main className="flex-1 px-4 pb-28">
        {itemsQuery.isLoading && <p className="py-10 text-center text-slate-500">Lade…</p>}

        {empty && (
          <p className="py-16 text-center text-slate-500">
            Liste ist leer.
            <br />
            Tippe auf <span className="text-accent">＋</span>, um etwas hinzuzufügen.
          </p>
        )}

        {groups.map((group) => (
          <section key={group.category.id} className="mt-5">
            <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              <span>{group.category.emoji}</span>
              {group.category.name}
            </h2>
            <ul>
              {group.items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  category={categoryById.get(item.categoryId)}
                  onToggle={(it) => patchItem.mutate({ id: it.id, patch: { inCart: true } })}
                  onPickCategory={(it) => setPicking(it)}
                  onDelete={(it) => deleteItem.mutate(it.id)}
                />
              ))}
            </ul>
          </section>
        ))}

        {inCart.length > 0 && (
          <section className="mt-8 opacity-60">
            <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-500">
              🛒 Im Wagen ({inCart.length})
            </h2>
            <ul>
              {inCart.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  category={categoryById.get(item.categoryId)}
                  onToggle={(it) => patchItem.mutate({ id: it.id, patch: { inCart: false } })}
                  onPickCategory={() => undefined}
                  onDelete={(it) => deleteItem.mutate(it.id)}
                />
              ))}
            </ul>
          </section>
        )}
      </main>

      <Fab label="Artikel hinzufügen" onClick={() => setAddOpen(true)} />

      {addOpen && (
        <QuickAddSheet onAdd={(name) => addItem.mutate(name)} onClose={() => setAddOpen(false)} />
      )}

      {picking && (
        <CategoryPicker
          categories={categories}
          onPick={(categoryId) => {
            patchItem.mutate({ id: picking.id, patch: { categoryId } });
            setPicking(null);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  );
}
