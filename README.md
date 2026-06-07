# 🛒 Einkaufsliste

Mobile-first **PWA** Einkaufsliste mit automatischer deutscher Kategorisierung.
Ohne App-Store aufs Handy installierbar („Zum Startbildschirm hinzufügen").

- Schnell hinzufügen über den großen **„+"-Button** (Eingabe bleibt fokussiert).
- **Tap auf die Zeile** = abhaken → wandert nach „Im Wagen".
- **Automatische Kategorien** (Gemüse, Kühlwaren, Fleisch …) per deutschem
  Wörterbuch — offline, sofort, und lernt aus deinen manuellen Korrekturen.
- Liste bleibt **offline lesbar**.

Aufbau und Regeln: siehe [AGENTS.md](./AGENTS.md) und [ARCHITECTURE.md](./ARCHITECTURE.md).

## Entwicklung

```bash
npm install          # einmalig
npm run dev          # API auf :8080, Web (Vite) auf :5173 mit /api-Proxy
```

Öffne http://localhost:5173 (Browser-DevTools → Geräte-Emulation für Handy-Ansicht).

## Qualität (ein Befehl)

```bash
npm run verify       # format + lint + typecheck + tests + contract-check
```

## Produktion / Deployment

Ein Docker-Container bündelt Frontend, API und SQLite:

```bash
docker build -t einkaufsliste .
docker run -p 8080:8080 -v einkaufsliste-data:/data einkaufsliste
```

Dann http://SERVER:8080 aufrufen. Datenbank liegt im Volume unter `/data/app.db`.
Konfig per Env: `PORT`, `HOST`, `DB_PATH`.

> **Vor öffentlichem Zugriff**: Es gibt im MVP **kein Auth**. Stelle einen
> Reverse-Proxy mit Basic-Auth davor, bevor der Server öffentlich erreichbar ist.

## Bekannte Folge-Aufgaben

- Echte PNG-Icons (192/512 + maskable) generieren; aktuell SVG-Icons. Für iOS ist
  ein PNG-`apple-touch-icon` empfehlenswert.
- Offline-**Schreib**-Sync (Outbox + `/api/sync`) für Mehrgeräte-Nutzung.
- Optionaler LLM-Fallback (Claude Haiku) für unbekannte Artikel.
- Auth für öffentliches Deployment.
