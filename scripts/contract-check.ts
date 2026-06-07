/**
 * Contract Self-Check — hält AGENTS.md ehrlich.
 *
 * Prüft load-bearing Fakten gegen den echten Code und failt das Gate bei Drift:
 *  1. Die drei Workspace-Pakete existieren.
 *  2. core exportiert categorize() und seedet >= 10 Kategorien.
 *  3. Keine verbotenen Cross-Imports (api↔web; core importiert weder api noch web).
 *  4. Eine feste Stichprobe deutscher Artikel wird korrekt kategorisiert.
 *
 * Läuft via `tsx scripts/contract-check.ts` (Teil von `npm run verify`).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { categorize, CATEGORIES } from '@shoppinglist/core';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const failures: string[] = [];
const fail = (msg: string) => failures.push(msg);

// 1) Pakete existieren
for (const pkg of ['core', 'api', 'web']) {
  if (!existsSync(join(ROOT, 'packages', pkg, 'package.json'))) {
    fail(`Paket packages/${pkg} fehlt.`);
  }
}

// 2) core-Vertrag
if (typeof categorize !== 'function') fail('core exportiert categorize() nicht.');
if (!Array.isArray(CATEGORIES) || CATEGORIES.length < 10) {
  fail(`core muss >= 10 Kategorien seeden (gefunden: ${CATEGORIES.length}).`);
}
if (!CATEGORIES.some((c) => c.id === 'sonstiges')) fail('Fallback-Kategorie "sonstiges" fehlt.');

// 3) Boundary-Check (Dependency-Regel ausführbar erzwungen)
function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx)$/.test(entry)) out.push(full);
  }
  return out;
}

const forbidden: Array<[string, string]> = [
  ['api', '@shoppinglist/web'],
  ['web', '@shoppinglist/api'],
  ['core', '@shoppinglist/api'],
  ['core', '@shoppinglist/web'],
];
for (const [pkg, banned] of forbidden) {
  for (const file of sourceFiles(join(ROOT, 'packages', pkg, 'src'))) {
    if (readFileSync(file, 'utf8').includes(banned)) {
      fail(`Boundary verletzt: ${file.replace(ROOT, '')} importiert ${banned}.`);
    }
  }
}

// 4) Kategorisierungs-Stichprobe (verhindert stillen Regress des Wörterbuchs)
const samples: Array<[string, string]> = [
  ['Vollmilch', 'kuehlwaren'],
  ['Bio-Tomaten', 'gemuese'],
  ['Hähnchenbrust', 'fleisch'],
  ['Eier', 'kuehlwaren'],
  ['Dosentomaten', 'konserven'],
  ['TK Pizza', 'tiefkuehl'],
  ['Apfel', 'obst'],
  ['Spülmittel', 'haushalt'],
];
for (const [name, expected] of samples) {
  const got = categorize(name);
  if (got !== expected) fail(`categorize("${name}") = "${got}", erwartet "${expected}".`);
}

if (failures.length > 0) {
  console.error('✗ Contract-Check fehlgeschlagen:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('✓ Contract-Check bestanden.');
