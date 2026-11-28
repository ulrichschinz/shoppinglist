import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildApp } from './app.js';

const port = Number(process.env.PORT ?? 8080);
const host = process.env.HOST ?? '0.0.0.0';
const dbPath = process.env.DB_PATH ?? join(process.cwd(), 'data', 'app.db');

// Datenverzeichnis sicherstellen.
mkdirSync(dirname(dbPath), { recursive: true });

// Ohne Passwort wäre die Liste öffentlich — in Produktion deshalb gar nicht erst starten.
const password = process.env.AUTH_PASSWORD?.trim();
const production = process.env.NODE_ENV === 'production';
if (!password && production) {
  console.error('AUTH_PASSWORD ist nicht gesetzt — Start abgebrochen.');
  process.exit(1);
}
if (!password) console.warn('AUTH_PASSWORD nicht gesetzt — API läuft ohne Anmeldung.');

const { app } = buildApp({
  auth: password ? { password, secureCookie: production } : undefined,
});

app
  .listen({ port, host })
  .then(() => console.log(`Einkaufsliste läuft auf http://${host}:${port} (DB: ${dbPath})`))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
