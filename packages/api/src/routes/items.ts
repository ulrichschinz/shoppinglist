import type { FastifyInstance } from 'fastify';
import type { ItemPatch } from '@shoppinglist/core';
import type { ShoppingDb } from '../db.js';

export function registerItemRoutes(app: FastifyInstance, db: ShoppingDb): void {
  // Liste abrufen. ?done=1 schließt abgehakte Artikel ein (Standard: nur offene).
  app.get<{ Querystring: { done?: string } }>('/api/items', async (req) => {
    const includeDone = req.query.done === '1' || req.query.done === 'true';
    return db.listItems(includeDone);
  });

  // Artikel anlegen — Kategorie wird serverseitig (gelernt/Wörterbuch) vergeben.
  app.post<{ Body: { name?: unknown; quantity?: unknown } }>('/api/items', async (req, reply) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) return reply.code(400).send({ error: 'name ist erforderlich' });
    const quantity = typeof req.body?.quantity === 'string' ? req.body.quantity : null;
    const item = db.addItem({ name, quantity });
    return reply.code(201).send(item);
  });

  // Abhaken / Umkategorisieren / Umbenennen / Sortieren — alles über einen Endpoint.
  app.patch<{ Params: { id: string }; Body: ItemPatch }>('/api/items/:id', async (req, reply) => {
    const patch = req.body ?? {};
    const updated = db.patchItem(req.params.id, patch);
    if (!updated) return reply.code(404).send({ error: 'Artikel nicht gefunden' });
    return updated;
  });

  // Soft-Delete.
  app.delete<{ Params: { id: string } }>('/api/items/:id', async (req, reply) => {
    const ok = db.softDeleteItem(req.params.id);
    if (!ok) return reply.code(404).send({ error: 'Artikel nicht gefunden' });
    return reply.code(204).send();
  });
}
