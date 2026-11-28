import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  categorize,
  type AuthSession,
  type Category,
  type Device,
  type Item,
  type ItemPatch,
} from '@shoppinglist/core';
import { api } from './client.js';

const ITEMS_KEY = ['items'] as const;
const CATEGORIES_KEY = ['categories'] as const;
export const SESSION_KEY = ['session'] as const;
const DEVICES_KEY = ['devices'] as const;

/** Anmeldestatus dieses Geräts. Offline liefert der Service Worker den letzten Stand. */
export function useSession() {
  return useQuery<AuthSession>({
    queryKey: SESSION_KEY,
    queryFn: api.session,
    staleTime: Infinity,
  });
}

/** Einmaliger Login; danach hält das Cookie das Gerät dauerhaft angemeldet. */
export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (password: string) => api.login(password),
    onSuccess: (session) => {
      qc.setQueryData<AuthSession>(SESSION_KEY, session);
      return qc.invalidateQueries();
    },
  });
}

export function useDevices() {
  return useQuery<Device[]>({ queryKey: DEVICES_KEY, queryFn: api.listDevices });
}

/** Gerät abmelden. Trifft es das eigene, landet die App wieder auf dem Login. */
export function useRemoveDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (device: Device) => api.removeDevice(device.id),
    onSuccess: async (_res, device) => {
      if (!device.current) return qc.invalidateQueries({ queryKey: DEVICES_KEY });
      // Eigene Abmeldung: offline gecachte Listen-Daten nicht auf dem Gerät zurücklassen.
      await globalThis.caches?.delete('api-cache').catch(() => undefined);
      // Erst den Status setzen (schaltet auf den Login um), dann den Rest verwerfen.
      // qc.clear() würde auch die Session-Query entfernen und die App bekäme nichts mit.
      qc.setQueryData<AuthSession>(SESSION_KEY, { authRequired: true, authenticated: false });
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== SESSION_KEY[0] });
    },
  });
}

export function useCategories() {
  return useQuery<Category[]>({
    queryKey: CATEGORIES_KEY,
    queryFn: api.listCategories,
    staleTime: Infinity, // Kategorien ändern sich praktisch nie.
  });
}

export function useItems() {
  return useQuery<Item[]>({ queryKey: ITEMS_KEY, queryFn: api.listItems });
}

/** Artikel hinzufügen — optimistisch, Kategorie sofort lokal via core.categorize. */
export function useAddItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.createItem({ name }),
    onMutate: async (name: string) => {
      await qc.cancelQueries({ queryKey: ITEMS_KEY });
      const prev = qc.getQueryData<Item[]>(ITEMS_KEY) ?? [];
      const now = new Date().toISOString();
      const optimistic: Item = {
        id: `temp-${crypto.randomUUID()}`,
        name: name.trim(),
        categoryId: categorize(name),
        quantity: null,
        inCart: false,
        position: Number.MAX_SAFE_INTEGER,
        createdAt: now,
        updatedAt: now,
      };
      qc.setQueryData<Item[]>(ITEMS_KEY, [...prev, optimistic]);
      return { prev };
    },
    onError: (_err, _name, ctx) => {
      if (ctx?.prev) qc.setQueryData(ITEMS_KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ITEMS_KEY }),
  });
}

/** Abhaken / Umkategorisieren / Umbenennen / Sortieren — optimistisch. */
export function usePatchItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ItemPatch }) => api.patchItem(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: ITEMS_KEY });
      const prev = qc.getQueryData<Item[]>(ITEMS_KEY) ?? [];
      qc.setQueryData<Item[]>(
        ITEMS_KEY,
        prev.map((it) =>
          it.id === id
            ? {
                ...it,
                ...('inCart' in patch ? { inCart: patch.inCart! } : {}),
                ...('categoryId' in patch ? { categoryId: patch.categoryId! } : {}),
                ...('name' in patch ? { name: patch.name! } : {}),
                ...('quantity' in patch ? { quantity: patch.quantity ?? null } : {}),
                ...('position' in patch ? { position: patch.position! } : {}),
              }
            : it,
        ),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(ITEMS_KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ITEMS_KEY }),
  });
}

/** Artikel löschen — optimistisch entfernen. */
export function useDeleteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteItem(id),
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: ITEMS_KEY });
      const prev = qc.getQueryData<Item[]>(ITEMS_KEY) ?? [];
      qc.setQueryData<Item[]>(
        ITEMS_KEY,
        prev.filter((it) => it.id !== id),
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(ITEMS_KEY, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ITEMS_KEY }),
  });
}
