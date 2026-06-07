import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildApp } from './app.js';

const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? '0.0.0.0';
const dbPath = process.env.DB_PATH ?? join(process.cwd(), 'data', 'app.db');

// Datenverzeichnis sicherstellen.
mkdirSync(dirname(dbPath), { recursive: true });

const { app } = buildApp();

app
  .listen({ port, host })
  .then(() => console.log(`Einkaufsliste läuft auf http://${host}:${port} (DB: ${dbPath})`))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
