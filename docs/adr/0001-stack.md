# ADR 0001 — Stack: All-TypeScript Monorepo, PWA, SQLite, Wörterbuch-Kategorisierung

- Datum: 2026-06-06
- Status: angenommen

## Kontext

Mobile-first Einkaufsliste. Hauptfall Handy: schnell per „+" hinzufügen, leicht
abhaken, automatische Kategorisierung. Muss **ohne App-Store** aufs Handy
installierbar sein. Backend wird später auf einem Server deployt; soll portabel
bleiben. Greenfield-Repo unter `software-repo-prompt.md`-Konventionen (MODE A).

## Entscheidung

1. **PWA** (vite-plugin-pwa: Manifest + Service Worker) → „Zum Startbildschirm
   hinzufügen", offline lesbar — erfüllt „ohne App-Store installierbar".
2. **All-TypeScript Monorepo** (npm workspaces): `core`, `api`, `web`. Eine
   Sprache; die Kategorisierung lebt **einmal** im `core` und wird von Client und
   Server genutzt (keine Doppel-Logik in zwei Sprachen).
3. **Backend**: Fastify + eingebautes **node:sqlite** (Node 24+, kein natives
   Modul/Build-Tooling), serviert das gebaute Frontend mit (gleicher Origin, kein
   CORS). Ein Docker-Container + eine SQLite-Datei.
4. **Kategorisierung**: deterministisches deutsches Stichwort-Wörterbuch
   (offline, sofort, kostenlos), lernt aus manuellen Korrekturen
   (`learned_overrides`).
5. **Nutzung**: Single-User/privat → **kein Auth** im MVP.

## Begründung der Alternativen-Ablehnung

- **Go Single-Binary** (geprüfte Alternative): maximal portabel, aber die
  Kategorisierungslogik müsste in Go **und** TS doppelt gepflegt werden. Mit
  All-TS bleibt sie DRY; Node-in-Docker ist portabel genug.
- **LLM-Kategorisierung als Default**: fügt Latenz, Kosten, API-Abhängigkeit und
  Offline-Bruch hinzu. Wörterbuch ist für eine snappy Handy-App richtig; LLM ist
  optionaler Long-Tail-Ausbau (zurückgestellt).
- **Voller Offline-Schreib-Sync**: für Single-User nicht nötig. Schema ist
  vorbereitet (updated_at/deleted_at/UUID), Sync später ohne Migration nachrüstbar.

## Konsequenzen

- node:sqlite ist erst ab Node 24 stabil/unflagged → CI, Docker und `engines`
  sind entsprechend gepinnt (Node 24; lokal getestet auf Node 26).
- `embed`-artige Kopplung: Frontend-Änderung erfordert neuen Build des Web-Bundles.
- Wörterbuch-Lücken landen in „Sonstiges"; manuelle Korrektur ist das Sicherheitsventil
  und wird gelernt.
