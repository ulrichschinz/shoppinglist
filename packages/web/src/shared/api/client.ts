import type { AuthSession, Category, Device, Item, ItemPatch, NewItem } from '@shoppinglist/core';

/** HTTP-Fehler mit Statuscode, damit Aufrufer z. B. 401 und 429 unterscheiden können. */
export class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

/** Meldet, wenn der Server die Sitzung nicht (mehr) kennt — die App zeigt dann den Login. */
export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

function check(res: Response): Response {
  if (res.status === 401) unauthorizedListeners.forEach((l) => l());
  if (!res.ok) throw new HttpError(res.status);
  return res;
}

const json = <T>(res: Response): Promise<T> => check(res).json() as Promise<T>;
const empty = (res: Response): void => void check(res);

const jsonBody = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  listItems: (): Promise<Item[]> => fetch('/api/items?done=1').then((r) => json<Item[]>(r)),

  listCategories: (): Promise<Category[]> =>
    fetch('/api/categories').then((r) => json<Category[]>(r)),

  createItem: (input: NewItem): Promise<Item> =>
    fetch('/api/items', jsonBody('POST', input)).then((r) => json<Item>(r)),

  patchItem: (id: string, patch: ItemPatch): Promise<Item> =>
    fetch(`/api/items/${id}`, jsonBody('PATCH', patch)).then((r) => json<Item>(r)),

  deleteItem: (id: string): Promise<void> =>
    fetch(`/api/items/${id}`, { method: 'DELETE' }).then(empty),

  session: (): Promise<AuthSession> => fetch('/api/auth/session').then((r) => json<AuthSession>(r)),

  /** Wirft bei falschem Passwort HttpError(401), ohne die Unauthorized-Listener auszulösen. */
  login: (password: string): Promise<AuthSession> =>
    fetch('/api/auth/login', jsonBody('POST', { password })).then((r) => {
      if (!r.ok) throw new HttpError(r.status);
      return r.json() as Promise<AuthSession>;
    }),

  listDevices: (): Promise<Device[]> => fetch('/api/auth/devices').then((r) => json<Device[]>(r)),

  removeDevice: (id: string): Promise<void> =>
    fetch(`/api/auth/devices/${id}`, { method: 'DELETE' }).then(empty),
};
