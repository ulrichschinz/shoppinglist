import type { Category, Item, ItemPatch, NewItem } from '@shoppinglist/core';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  listItems: (): Promise<Item[]> => fetch('/api/items?done=1').then((r) => json<Item[]>(r)),

  listCategories: (): Promise<Category[]> =>
    fetch('/api/categories').then((r) => json<Category[]>(r)),

  createItem: (input: NewItem): Promise<Item> =>
    fetch('/api/items', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    }).then((r) => json<Item>(r)),

  patchItem: (id: string, patch: ItemPatch): Promise<Item> =>
    fetch(`/api/items/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(patch),
    }).then((r) => json<Item>(r)),

  deleteItem: (id: string): Promise<void> =>
    fetch(`/api/items/${id}`, { method: 'DELETE' }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
    }),
};
