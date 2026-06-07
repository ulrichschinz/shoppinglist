/**
 * Normalisiert einen deutschen Produktnamen für den Wörterbuch-Abgleich:
 * - Kleinschreibung
 * - Umlaut-/ß-Folding (ä→ae, ö→oe, ü→ue, ß→ss)
 * - Nicht-Buchstaben (Bindestriche, Ziffern, Klammern) werden zu Leerzeichen
 * - Mehrfache Leerzeichen kollabiert, getrimmt
 *
 * Beispiele: "Bio-Tomaten" → "bio tomaten", "Vollmilch 1,5%" → "vollmilch".
 */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/[0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Erzeugt mögliche Singularformen eines deutschen Tokens durch Abschneiden
 * gängiger Pluralendungen. Bewusst simpel (kein vollständiger Stemmer) — der
 * Substring-Abgleich in categorize() fängt den Rest ab.
 */
export function singularForms(token: string): string[] {
  const forms = new Set<string>([token]);
  const suffixes = ['en', 'er', 'e', 'n', 's'];
  for (const suffix of suffixes) {
    // Reststamm muss mind. 2 Zeichen behalten, sonst entsteht Müll.
    if (token.endsWith(suffix) && token.length - suffix.length >= 2) {
      forms.add(token.slice(0, -suffix.length));
    }
  }
  return [...forms];
}
