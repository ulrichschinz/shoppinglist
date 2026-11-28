/** Eine Einkaufslisten-Kategorie (z. B. Gemüse, Kühlwaren). */
export interface Category {
  /** stabiler slug, z. B. "kuehlwaren" */
  id: string;
  /** Anzeigename, z. B. "Kühlwaren" */
  name: string;
  /** Sortierreihenfolge = Ladenlauf (klein = zuerst) */
  sortOrder: number;
  /** Emoji für die UI */
  emoji: string;
}

/** Ein Artikel auf der Einkaufsliste. */
export interface Item {
  /** client-generierte UUID (ermöglicht späteren Offline-Sync ohne Kollision) */
  id: string;
  name: string;
  categoryId: string;
  /** optionale Mengenangabe, z. B. "2", "500g" */
  quantity: string | null;
  /** abgehakt / im Einkaufswagen */
  inCart: boolean;
  /** Sortierposition innerhalb der Kategorie */
  position: number;
  createdAt: string;
  updatedAt: string;
}

/** Payload zum Anlegen eines Artikels. */
export interface NewItem {
  name: string;
  quantity?: string | null;
}

/** Felder, die per PATCH änderbar sind. */
export interface ItemPatch {
  name?: string;
  categoryId?: string;
  quantity?: string | null;
  inCart?: boolean;
  position?: number;
}

/** Anmeldestatus des aktuellen Geräts (GET /api/auth/session). */
export interface AuthSession {
  /** false = Server läuft ohne Passwort (lokale Entwicklung) */
  authRequired: boolean;
  authenticated: boolean;
}

/** Ein dauerhaft angemeldetes Gerät (GET /api/auth/devices). */
export interface Device {
  id: string;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  /** true = das Gerät, das gerade anfragt */
  current: boolean;
}
