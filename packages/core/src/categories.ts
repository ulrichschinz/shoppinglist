import type { Category } from './types.js';

/** Fallback-Kategorie für unbekannte Artikel. */
export const FALLBACK_CATEGORY_ID = 'sonstiges';

/**
 * Die deutschen Kategorien in sinnvoller Ladenlauf-Reihenfolge.
 * sortOrder bestimmt die Gruppierung in der Liste.
 */
export const CATEGORIES: readonly Category[] = [
  { id: 'obst', name: 'Obst', sortOrder: 10, emoji: '🍎' },
  { id: 'gemuese', name: 'Gemüse', sortOrder: 20, emoji: '🥕' },
  { id: 'kuehlwaren', name: 'Kühlwaren', sortOrder: 30, emoji: '🧀' },
  { id: 'fleisch', name: 'Fleisch', sortOrder: 40, emoji: '🥩' },
  { id: 'wurst', name: 'Wurst & Aufschnitt', sortOrder: 50, emoji: '🥓' },
  { id: 'fisch', name: 'Fisch', sortOrder: 60, emoji: '🐟' },
  { id: 'tiefkuehl', name: 'Tiefkühl', sortOrder: 70, emoji: '🧊' },
  { id: 'backwaren', name: 'Backwaren', sortOrder: 80, emoji: '🥖' },
  { id: 'vorrat', name: 'Trockenwaren & Vorrat', sortOrder: 90, emoji: '🍝' },
  { id: 'konserven', name: 'Konserven', sortOrder: 100, emoji: '🥫' },
  { id: 'suesswaren', name: 'Süßwaren & Snacks', sortOrder: 110, emoji: '🍫' },
  { id: 'getraenke', name: 'Getränke', sortOrder: 120, emoji: '🥤' },
  { id: 'drogerie', name: 'Drogerie', sortOrder: 130, emoji: '🧴' },
  { id: 'haushalt', name: 'Haushalt', sortOrder: 140, emoji: '🧻' },
  { id: 'sonstiges', name: 'Sonstiges', sortOrder: 999, emoji: '🛒' },
];

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: string): Category | undefined {
  return BY_ID.get(id);
}

export function isKnownCategory(id: string): boolean {
  return BY_ID.has(id);
}
