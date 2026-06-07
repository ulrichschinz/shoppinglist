import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { Item } from '@shoppinglist/core';
import { buildApp } from './app.js';
import { createDb, type ShoppingDb } from './db.js';

let app: FastifyInstance;
let db: ShoppingDb;

beforeEach(() => {
  db = createDb(':memory:');
  app = buildApp({ db, serveStatic: false }).app;
});

afterEach(async () => {
  await app.close();
  db.close();
});

describe('API', () => {
  it('legt einen Artikel an und kategorisiert automatisch', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/items',
      payload: { name: 'Milch' },
    });
    expect(res.statusCode).toBe(201);
    const item = res.json<Item>();
    expect(item.categoryId).toBe('kuehlwaren');
    expect(item.inCart).toBe(false);
    expect(item.id).toBeTruthy();
  });

  it('lehnt leere Namen ab', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/items', payload: { name: '  ' } });
    expect(res.statusCode).toBe(400);
  });

  it('hakt einen Artikel per PATCH ab', async () => {
    const created = (
      await app.inject({ method: 'POST', url: '/api/items', payload: { name: 'Apfel' } })
    ).json<Item>();
    const patched = await app.inject({
      method: 'PATCH',
      url: `/api/items/${created.id}`,
      payload: { inCart: true },
    });
    expect(patched.statusCode).toBe(200);
    expect(patched.json<Item>().inCart).toBe(true);
  });

  it('merkt sich eine manuelle Kategorie (learned override)', async () => {
    const created = (
      await app.inject({ method: 'POST', url: '/api/items', payload: { name: 'Quingo' } })
    ).json<Item>();
    expect(created.categoryId).toBe('sonstiges');

    await app.inject({
      method: 'PATCH',
      url: `/api/items/${created.id}`,
      payload: { categoryId: 'obst' },
    });

    // Neuer Artikel mit gleichem Namen erbt jetzt die gelernte Kategorie.
    const again = (
      await app.inject({ method: 'POST', url: '/api/items', payload: { name: 'Quingo' } })
    ).json<Item>();
    expect(again.categoryId).toBe('obst');
  });

  it('soft-deleted und blendet den Artikel aus', async () => {
    const created = (
      await app.inject({ method: 'POST', url: '/api/items', payload: { name: 'Brot' } })
    ).json<Item>();
    const del = await app.inject({ method: 'DELETE', url: `/api/items/${created.id}` });
    expect(del.statusCode).toBe(204);

    const list = (await app.inject({ method: 'GET', url: '/api/items?done=1' })).json<Item[]>();
    expect(list.find((i) => i.id === created.id)).toBeUndefined();
  });

  it('liefert die geseedeten Kategorien', async () => {
    const cats = (await app.inject({ method: 'GET', url: '/api/categories' })).json<unknown[]>();
    expect(cats.length).toBeGreaterThanOrEqual(10);
  });
});
