import { QueryClient } from '@tanstack/react-query';
import type { AuthSession } from '@shoppinglist/core';
import { HttpError, onUnauthorized } from '../shared/api/client.js';
import { SESSION_KEY } from '../shared/api/hooks.js';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Auf dem Handy oft Reconnect — frische Daten holen, aber Cache offline zeigen.
      staleTime: 5_000,
      // Ein 401 wird durch Wiederholen nicht besser — dann ist der Login dran.
      retry: (count, error) => count < 1 && !(error instanceof HttpError && error.status === 401),
      refetchOnWindowFocus: true,
    },
  },
});

// Kennt der Server die Sitzung nicht mehr (Gerät abgemeldet, Passwort geändert),
// schaltet die App auf den Login um.
onUnauthorized(() => {
  queryClient.setQueryData<AuthSession>(SESSION_KEY, { authRequired: true, authenticated: false });
});
