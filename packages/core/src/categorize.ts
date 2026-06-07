import { DICTIONARY } from './dictionary.js';
import { FALLBACK_CATEGORY_ID } from './categories.js';
import { normalize, singularForms } from './normalize.js';

/** Stichwörter mit Länge >= 4, nach Länge absteigend — für den Compound-/Substring-Abgleich. */
const SUBSTRING_KEYS = Object.keys(DICTIONARY)
  .filter((k) => k.length >= 4)
  .sort((a, b) => b.length - a.length);

/**
 * Ordnet einen deutschen Produktnamen einer Kategorie-ID zu.
 *
 * Reihenfolge:
 *   1) Qualifier-Vorabprüfung: "dose"/"konserve" → Konserven; "tk"/"tiefgekühlt" → Tiefkühl.
 *   2) Exakter Token-Treffer (jedes Wort des Namens).
 *   3) Singularformen der Tokens (einfache Pluralrückbildung).
 *   4) Compound-/Substring-Treffer (längstes Stichwort gewinnt, z. B. "vollmilch" → "milch").
 *   5) Fallback: "sonstiges".
 *
 * Rein und deterministisch — identisch im Client (optimistische UI) und im Server nutzbar.
 */
export function categorize(name: string): string {
  const n = normalize(name);
  if (!n) return FALLBACK_CATEGORY_ID;

  const tokens = n.split(' ');

  // 1) Qualifier
  if (n.includes('dose') || n.includes('konserve')) return 'konserven';
  if (
    tokens.includes('tk') ||
    n.includes('tiefkuehl') ||
    n.includes('tiefgekuehlt') ||
    n.includes('gefroren')
  )
    return 'tiefkuehl';

  // 2) Exakter Token-Treffer
  for (const token of tokens) {
    const hit = DICTIONARY[token];
    if (hit) return hit;
  }

  // 3) Singularformen
  for (const token of tokens) {
    for (const form of singularForms(token)) {
      const hit = DICTIONARY[form];
      if (hit) return hit;
    }
  }

  // 4) Compound-/Substring-Treffer
  for (const key of SUBSTRING_KEYS) {
    if (n.includes(key)) return DICTIONARY[key];
  }

  // 5) Fallback
  return FALLBACK_CATEGORY_ID;
}
