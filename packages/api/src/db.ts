import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import type { DatabaseSync as DatabaseSyncCtor } from 'node:sqlite';

// node:sqlite ist ein junger Builtin, den Bundler (Vite/Vitest) noch nicht als
// extern erkennen — sie strippen 'node:' und suchen vergeblich 'sqlite'. Über
// createRequire wird das Modul erst zur Laufzeit geladen, am Bundler vorbei.
// Der Typ kommt rein über `import type` (zur Laufzeit entfernt).
const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire('node:sqlite') as {
  DatabaseSync: typeof DatabaseSyncCtor;
};
import {
  CATEGORIES,
  categorize,
  isKnownCategory,
  normalize,
  type Item,
  type ItemPatch,
  type NewItem,
} from '@shoppinglist/core';

interface ItemRow {
  id: string;
  name: string;
  category_id: string;
  quantity: string | null;
  in_cart: number;
  position: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function rowToItem(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    quantity: row.quantity,
    inCart: row.in_cart === 1,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Eine Geräte-Sitzung. Das Token selbst wird nie gespeichert, nur sein Hash. */
export interface SessionRecord {
  id: string;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
}

interface SessionRow {
  id: string;
  user_agent: string | null;
  created_at: string;
  last_seen_at: string;
}

function rowToSession(row: SessionRow): SessionRecord {
  return {
    id: row.id,
    userAgent: row.user_agent,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
  };
}

export interface ShoppingDb {
  listItems(includeDone: boolean): Item[];
  getItem(id: string): Item | undefined;
  addItem(input: NewItem): Item;
  patchItem(id: string, patch: ItemPatch): Item | undefined;
  softDeleteItem(id: string): boolean;
  listCategories(): typeof CATEGORIES;
  createSession(input: { tokenHash: string; epoch: string; userAgent: string | null }): string;
  findSession(tokenHash: string): SessionRecord | undefined;
  touchSession(id: string): void;
  listSessions(): SessionRecord[];
  deleteSession(id: string): boolean;
  /** Entfernt Sitzungen eines früheren Passworts (epoch = Fingerabdruck des Passworts). */
  deleteSessionsExceptEpoch(epoch: string): void;
  close(): void;
}

/**
 * Öffnet (oder erstellt) die SQLite-Datenbank (eingebautes node:sqlite, kein
 * natives Modul), legt das Schema an und seedet die Kategorien. `:memory:` für Tests.
 */
export function createDb(path: string): ShoppingDb {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      emoji      TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id),
      quantity    TEXT,
      in_cart     INTEGER NOT NULL DEFAULT 0,
      position    INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL,
      deleted_at  TEXT
    );

    CREATE TABLE IF NOT EXISTS learned_overrides (
      name_normalized TEXT PRIMARY KEY,
      category_id     TEXT NOT NULL REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id           TEXT PRIMARY KEY,
      token_hash   TEXT NOT NULL UNIQUE,
      epoch        TEXT NOT NULL,
      user_agent   TEXT,
      created_at   TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_items_active ON items(deleted_at, category_id, position);
  `);

  // Kategorien seeden / aktualisieren (idempotent).
  const upsertCategory = db.prepare(
    `INSERT INTO categories (id, name, sort_order, emoji) VALUES (@id, @name, @sortOrder, @emoji)
     ON CONFLICT(id) DO UPDATE SET name = @name, sort_order = @sortOrder, emoji = @emoji`,
  );
  for (const c of CATEGORIES) upsertCategory.run({ ...c });

  // Prepared statements
  const selectActive = db.prepare(
    `SELECT * FROM items WHERE deleted_at IS NULL ORDER BY category_id, position, created_at`,
  );
  const selectActiveOpen = db.prepare(
    `SELECT * FROM items WHERE deleted_at IS NULL AND in_cart = 0 ORDER BY category_id, position, created_at`,
  );
  const selectById = db.prepare(`SELECT * FROM items WHERE id = ?`);
  const selectOverride = db.prepare(
    `SELECT category_id FROM learned_overrides WHERE name_normalized = ?`,
  );
  const nextPosition = db.prepare(
    `SELECT COALESCE(MAX(position), 0) + 1 AS pos FROM items WHERE category_id = ? AND deleted_at IS NULL`,
  );
  const insertItem = db.prepare(
    `INSERT INTO items (id, name, category_id, quantity, in_cart, position, created_at, updated_at, deleted_at)
     VALUES (@id, @name, @category_id, @quantity, @in_cart, @position, @created_at, @updated_at, NULL)`,
  );
  // Wir übergeben volle Row-Objekte (inkl. nicht referenzierter Spalten).
  insertItem.setAllowUnknownNamedParameters(true);
  const updateItem = db.prepare(
    `UPDATE items SET name=@name, category_id=@category_id, quantity=@quantity,
     in_cart=@in_cart, position=@position, updated_at=@updated_at WHERE id=@id`,
  );
  updateItem.setAllowUnknownNamedParameters(true);
  const upsertOverride = db.prepare(
    `INSERT INTO learned_overrides (name_normalized, category_id) VALUES (?, ?)
     ON CONFLICT(name_normalized) DO UPDATE SET category_id = excluded.category_id`,
  );

  const insertSession = db.prepare(
    `INSERT INTO sessions (id, token_hash, epoch, user_agent, created_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const selectSessionByHash = db.prepare(`SELECT * FROM sessions WHERE token_hash = ?`);
  const selectSessions = db.prepare(`SELECT * FROM sessions ORDER BY last_seen_at DESC`);
  const touchSession = db.prepare(`UPDATE sessions SET last_seen_at = ? WHERE id = ?`);
  const deleteSession = db.prepare(`DELETE FROM sessions WHERE id = ?`);
  const deleteOtherEpochs = db.prepare(`DELETE FROM sessions WHERE epoch <> ?`);

  /** Lernende Kategorisierung: zuerst gemerkte Korrektur, sonst Wörterbuch. */
  function resolveCategory(name: string): string {
    const learned = selectOverride.get(normalize(name)) as { category_id: string } | undefined;
    return learned?.category_id ?? categorize(name);
  }

  return {
    listItems(includeDone) {
      const rows = (includeDone ? selectActive : selectActiveOpen).all() as unknown as ItemRow[];
      return rows.map(rowToItem);
    },

    getItem(id) {
      const row = selectById.get(id) as unknown as ItemRow | undefined;
      return row && row.deleted_at === null ? rowToItem(row) : undefined;
    },

    addItem(input) {
      const now = new Date().toISOString();
      const categoryId = resolveCategory(input.name);
      const pos = (nextPosition.get(categoryId) as unknown as { pos: number }).pos;
      const item: ItemRow = {
        id: randomUUID(),
        name: input.name.trim(),
        category_id: categoryId,
        quantity: input.quantity ?? null,
        in_cart: 0,
        position: pos,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      };
      insertItem.run({ ...item });
      return rowToItem(item);
    },

    patchItem(id, patch) {
      const row = selectById.get(id) as unknown as ItemRow | undefined;
      if (!row || row.deleted_at !== null) return undefined;

      const next: ItemRow = { ...row };
      if (patch.name !== undefined) next.name = patch.name.trim();
      if (patch.quantity !== undefined) next.quantity = patch.quantity;
      if (patch.inCart !== undefined) next.in_cart = patch.inCart ? 1 : 0;
      if (patch.position !== undefined) next.position = patch.position;
      if (patch.categoryId !== undefined) {
        if (!isKnownCategory(patch.categoryId)) return undefined;
        next.category_id = patch.categoryId;
        // Manuelle Kategorie-Wahl merken, damit die App dazulernt.
        upsertOverride.run(normalize(next.name), patch.categoryId);
      }
      next.updated_at = new Date().toISOString();

      updateItem.run({ ...next });
      return rowToItem(next);
    },

    softDeleteItem(id) {
      const now = new Date().toISOString();
      const res = db
        .prepare(
          `UPDATE items SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`,
        )
        .run(now, now, id);
      return Number(res.changes) > 0;
    },

    listCategories() {
      return CATEGORIES;
    },

    createSession({ tokenHash, epoch, userAgent }) {
      const id = randomUUID();
      const now = new Date().toISOString();
      insertSession.run(id, tokenHash, epoch, userAgent, now, now);
      return id;
    },

    findSession(tokenHash) {
      const row = selectSessionByHash.get(tokenHash) as unknown as SessionRow | undefined;
      return row ? rowToSession(row) : undefined;
    },

    touchSession(id) {
      touchSession.run(new Date().toISOString(), id);
    },

    listSessions() {
      return (selectSessions.all() as unknown as SessionRow[]).map(rowToSession);
    },

    deleteSession(id) {
      return Number(deleteSession.run(id).changes) > 0;
    },

    deleteSessionsExceptEpoch(epoch) {
      deleteOtherEpochs.run(epoch);
    },

    close() {
      db.close();
    },
  };
}
