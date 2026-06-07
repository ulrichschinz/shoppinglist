import { describe, expect, it } from 'vitest';
import { CATEGORIES, type Item } from '@shoppinglist/core';
import { groupItems } from './grouping.js';

function item(partial: Partial<Item> & Pick<Item, 'id' | 'categoryId'>): Item {
  return {
    name: partial.name ?? partial.id,
    quantity: null,
    inCart: false,
    position: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('groupItems', () => {
  it('gruppiert offene Artikel nach Ladenlauf-Reihenfolge', () => {
    const items = [
      item({ id: 'a', categoryId: 'getraenke' }),
      item({ id: 'b', categoryId: 'obst' }),
    ];
    const { groups } = groupItems(items, [...CATEGORIES]);
    expect(groups.map((g) => g.category.id)).toEqual(['obst', 'getraenke']);
  });

  it('trennt abgehakte Artikel in inCart', () => {
    const items = [
      item({ id: 'a', categoryId: 'obst' }),
      item({ id: 'b', categoryId: 'obst', inCart: true }),
    ];
    const { groups, inCart } = groupItems(items, [...CATEGORIES]);
    expect(groups[0].items).toHaveLength(1);
    expect(inCart.map((i) => i.id)).toEqual(['b']);
  });

  it('lässt leere Kategorien weg', () => {
    const { groups } = groupItems([item({ id: 'a', categoryId: 'obst' })], [...CATEGORIES]);
    expect(groups).toHaveLength(1);
  });
});
