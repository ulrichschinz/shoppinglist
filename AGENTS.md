# AGENTS.md — Vertrag für dieses Repository

Diese Datei liest du **zuerst**. Sie ist die einzige autoritative Quelle für
„wie ist dieses Repo organisiert" und „wo kommt eine Änderung hin". Faktische
Aussagen hier werden von `scripts/contract-check.ts` gegen den echten Code
geprüft — driftet die Doku, wird das Gate rot.

## Was das ist

Einkaufsliste — eine mobile-first **PWA** (im Browser, ohne App-Store aufs Handy
installierbar) mit deutscher **Auto-Kategorisierung**. Backend portabel als ein
Container + SQLite. Ausführliche Struktur: siehe [ARCHITECTURE.md](./ARCHITECTURE.md).
Architekturentscheidungen: siehe [docs/adr/](./docs/adr/).

## Organisationsprinzip

Achse = **„was sich gemeinsam ändert"**. Monorepo (npm workspaces) mit drei Paketen
über einem geteilten Kern:

| Paket           | Zweck                                                                                 |
| --------------- | ------------------------------------------------------------------------------------- |
| `packages/core` | Reine Domäne: Typen, Kategorien, deutsche Kategorisierung. KEIN I/O, kein Framework.  |
| `packages/api`  | Fastify + SQLite (eingebautes node:sqlite). REST-API + serviert das gebaute Frontend. |
| `packages/web`  | Vite + React + Tailwind PWA. Mobile-first UI.                                         |

## Erlaubte Abhängigkeiten (ausführbar erzwungen)

- `web` darf `core` importieren. `api` darf `core` importieren.
- `core` importiert **nichts** aus dem Repo (keine api/web-Imports).
- `web` und `api` importieren sich **nie** gegenseitig.

Die Kategorisierung lebt **genau einmal** in `core` (`categorize`) und wird von
Client (optimistische UI) und Server (Persistenz) gleichermaßen genutzt — keine
Doppel-Logik. Diese Regeln prüft `scripts/contract-check.ts` per Quelltext-Scan.

## Wo kommt eine Änderung der Art X hin?

- **Neue/geänderte Kategorie oder Stichwort** → `packages/core/src/categories.ts`
  bzw. `dictionary.ts`. Stichwort-Schlüssel müssen **normalisiert** sein (siehe
  `normalize.ts`: ä→ae usw.). Stichprobe in `scripts/contract-check.ts` ergänzen.
- **Neues API-Verhalten / Endpoint** → `packages/api/src/routes/*` + `db.ts`,
  plus Test in `packages/api/src/app.test.ts`.
- **UI / Interaktion** → `packages/web/src/features/<feature>/`. Wiederverwendbares
  in `packages/web/src/shared/{ui,api,pwa}`.
- **Anmeldung / Geräte-Sitzungen** → `packages/api/src/auth.ts` (Hook schützt alle
  `/api`-Routen außer Login und Status), Test in `packages/api/src/auth.test.ts`;
  UI in `packages/web/src/features/auth/`. Neue `/api`-Routen sind automatisch geschützt.
- **Geteilter Typ** → `packages/core/src/types.ts`.

## Edit-Reihenfolge innerhalb einer Einheit

Datenmodell → öffentliche Schnittstelle/Schema → Logik → Verdrahtung → Tests.

## Acceptance Gate (ein Befehl)

```bash
npm run verify
```

führt aus: `prettier --check` → `eslint` → `tsc --noEmit` (alle Pakete) →
`vitest run` → `tsx scripts/contract-check.ts`. **Grün = mergebar.** CI ruft
denselben Befehl (`.github/workflows/ci.yml`).

Lokal entwickeln: `npm install` einmalig, dann `npm run dev` (startet API auf
:8080 und Vite auf :5173 mit Proxy auf /api).

## Bewusst zurückgestellt (dokumentierte Schuld)

Per Greenfield-MODE-A _nicht_ jetzt gebaut, Re-Open-Trigger in Klammern:
MCP-Code-Index & Scaffold-Generator (zweite Feature-Einheit entsteht),
Offline-Schreib-Sync (Mehrgeräte-Nutzung),
LLM-Kategorisierungs-Fallback (Wörterbuch-Lücken werden spürbar). Details:
[docs/adr/0001-stack.md](./docs/adr/0001-stack.md). Auth ist umgesetzt:
[docs/adr/0002-auth.md](./docs/adr/0002-auth.md).
