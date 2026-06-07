# Architektur

Siehe [AGENTS.md](./AGENTS.md) für die verbindlichen Regeln. Hier die Details.

## Verzeichnisbaum

```
shoppinglist/
  package.json            # npm workspaces + Gate-Script "verify"
  tsconfig.base.json      # geteilte TS-Optionen (moduleResolution: bundler, strict)
  eslint.config.js        # flat config (typescript-eslint)
  vitest.config.ts        # findet packages/**/src/**/*.test.ts (node-Umgebung)
  scripts/contract-check.ts
  Dockerfile              # multi-stage: web bauen → api startet & serviert dist
  .github/workflows/ci.yml

  packages/core/src/
    types.ts        # Item, Category, NewItem, ItemPatch
    categories.ts   # CATEGORIES (Ladenlauf-Reihenfolge), FALLBACK_CATEGORY_ID
    normalize.ts    # normalize(), singularForms()
    dictionary.ts   # DICTIONARY: normalisiertes Stichwort → Kategorie-ID
    categorize.ts   # categorize(name) → categoryId
    index.ts        # öffentliche API des Pakets

  packages/api/src/
    db.ts             # SQLite-Schema, Seed, CRUD, lernende Kategorisierung
    routes/items.ts   # GET/POST/PATCH/DELETE /api/items
    routes/categories.ts # GET /api/categories
    app.ts            # buildApp(): Fastify + Routen + statisches Frontend
    server.ts         # Start (PORT, DB_PATH)
    app.test.ts       # Smoke-/Charakterisierungstests via app.inject()

  packages/web/src/
    main.tsx          # React-Root + QueryClientProvider
    app/              # App, queryClient
    shared/api/       # fetch-Client + TanStack-Query-Hooks (optimistisch)
    shared/ui/        # Fab (UI-Primitive)
    shared/pwa/       # PwaStatus (Update/Offline), InstallHint
    features/list/    # List, ItemRow, grouping(+test)
    features/add/     # QuickAddSheet
    features/categories/ # CategoryPicker
  packages/web/public/  # icon.svg, icon-maskable.svg
  packages/web/vite.config.ts # vite-plugin-pwa (Manifest, Service Worker)
```

## Datenmodell (SQLite)

Spalten sind sync-tauglich gewählt (`updated_at`, `deleted_at`, client-fähige UUID),
damit späterer Offline-Schreib-Sync **ohne Migration** nachrüstbar ist.

- `categories(id, name, sort_order, emoji)` — geseedet aus `core.CATEGORIES`.
- `items(id, name, category_id, quantity, in_cart, position, created_at, updated_at, deleted_at)`
  — `in_cart` = abgehakt; `deleted_at` = Soft-Delete.
- `learned_overrides(name_normalized, category_id)` — gemerkte manuelle Korrekturen;
  `addItem` bevorzugt sie vor dem Wörterbuch → die App lernt dazu.

## REST-API (gleicher Origin, `/api`)

| Methode | Pfad              | Zweck                                            |
| ------- | ----------------- | ------------------------------------------------ |
| GET     | /api/items?done=1 | Liste (ohne `done`: nur offene)                  |
| POST    | /api/items        | `{name, quantity?}` → Auto-Kategorie, 201 + Item |
| PATCH   | /api/items/:id    | abhaken/umkategorisieren/umbenennen/sortieren    |
| DELETE  | /api/items/:id    | Soft-Delete (204)                                |
| GET     | /api/categories   | Kategorien inkl. sort_order/emoji                |

## Frontend-Datenfluss

TanStack Query hält den Items-Cache. Alle Mutationen sind **optimistisch**
(sofort im UI, Rollback bei Fehler). Beim Hinzufügen berechnet der Client die
Kategorie direkt über `core.categorize`, sodass der Artikel sofort in der
richtigen Gruppe erscheint. Der Service Worker (NetworkFirst auf `/api/`) hält
die letzte Liste offline lesbar.
