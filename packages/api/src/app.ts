import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import { createDb, type ShoppingDb } from './db.js';
import { registerAuth, type AuthOptions } from './auth.js';
import { registerItemRoutes } from './routes/items.js';
import { registerCategoryRoutes } from './routes/categories.js';

export interface BuildAppOptions {
  /** Vorhandene DB injizieren (Tests). Default: Datei aus DB_PATH bzw. ./data/app.db. */
  db?: ShoppingDb;
  /** Statisches Frontend ausliefern (Produktion). Default: true, falls dist existiert. */
  serveStatic?: boolean;
  /** Passwortschutz für /api. Ohne Angabe läuft die API offen (Entwicklung, Tests). */
  auth?: AuthOptions;
}

const WEB_DIST = fileURLToPath(new URL('../../web/dist', import.meta.url));

export function buildApp(opts: BuildAppOptions = {}): { app: FastifyInstance; db: ShoppingDb } {
  const db = opts.db ?? createDb(process.env.DB_PATH ?? join(process.cwd(), 'data', 'app.db'));
  const app = Fastify({ logger: false });

  // Zuerst registrieren: der Auth-Hook schützt alle /api-Routen.
  registerAuth(app, db, opts.auth);
  registerItemRoutes(app, db);
  registerCategoryRoutes(app, db);

  const serveStatic = opts.serveStatic ?? existsSync(WEB_DIST);
  if (serveStatic && existsSync(WEB_DIST)) {
    app.register(fastifyStatic, { root: WEB_DIST, wildcard: false });
    // SPA-Fallback: alles außer /api auf index.html (Client-Routing).
    app.setNotFoundHandler((req, reply) => {
      if (req.method === 'GET' && !req.url.startsWith('/api')) {
        return reply.sendFile('index.html');
      }
      return reply.code(404).send({ error: 'not found' });
    });
  }

  return { app, db };
}
