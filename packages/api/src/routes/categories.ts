import type { FastifyInstance } from 'fastify';
import type { ShoppingDb } from '../db.js';

export function registerCategoryRoutes(app: FastifyInstance, db: ShoppingDb): void {
  app.get('/api/categories', async () => db.listCategories());
}
