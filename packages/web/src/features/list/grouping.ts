import type { Category, Item } from '@shoppinglist/core';

export interface CategoryGroup {
  category: Category;
  items: Item[];
}

export interface GroupedList {
  /** offene Artikel, nach Kategorie (Ladenlauf-Reihenfolge) gruppiert */
  groups: CategoryGroup[];
  /** abgehakte Artikel ("Im Wagen") */
  inCart: Item[];
}

/**
 * Teilt die Items in offene (gruppiert nach Kategorie-sortOrder) und
 * abgehakte ("Im Wagen") auf. Leere Kategorien werden weggelassen.
 */
export function groupItems(items: Item[], categories: Category[]): GroupedList {
  const order = new Map(categories.map((c) => [c.id, c]));
  const open = items.filter((i) => !i.inCart);
  const inCart = items.filter((i) => i.inCart);

  const byCategory = new Map<string, Item[]>();
  for (const item of open) {
    const list = byCategory.get(item.categoryId) ?? [];
    list.push(item);
    byCategory.set(item.categoryId, list);
  }

  const groups: CategoryGroup[] = [...byCategory.entries()]
    .map(([categoryId, groupItemsList]) => ({
      category: order.get(categoryId) ?? {
        id: categoryId,
        name: categoryId,
        sortOrder: 998,
        emoji: '🛒',
      },
      items: groupItemsList.sort((a, b) => a.position - b.position),
    }))
    .sort((a, b) => a.category.sortOrder - b.category.sortOrder);

  return { groups, inCart };
}
