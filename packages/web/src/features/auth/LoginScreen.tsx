import { useState, type FormEvent } from 'react';
import { HttpError } from '../../shared/api/client.js';
import { useLogin } from '../../shared/api/hooks.js';

function errorText(error: unknown): string {
  if (error instanceof HttpError && error.status === 401) return 'Falsches Passwort.';
  if (error instanceof HttpError && error.status === 429) {
    return 'Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen.';
  }
  return 'Anmeldung fehlgeschlagen. Bitte Verbindung prüfen.';
}

/** Einmalige Anmeldung pro Gerät. */
export function LoginScreen() {
  const login = useLogin();
  const [password, setPassword] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (password) login.mutate(password);
  };

  return (
    <main className="mx-auto flex min-h-full max-w-sm flex-col justify-center px-6 pb-safe pt-safe">
      <h1 className="text-center text-3xl font-bold">🛒 Einkaufsliste</h1>
      <p className="mt-2 text-center text-sm text-slate-400">
        Einmal anmelden – dieses Gerät bleibt danach angemeldet.
      </p>

      <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
        {/* Fester Benutzername, damit der Passwort-Manager den Eintrag zuordnen kann. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value="einkaufsliste"
          readOnly
          hidden
        />
        <label htmlFor="password" className="text-sm text-slate-300">
          Passwort
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-xl bg-surface px-4 py-3 text-lg outline-none ring-accent focus:ring-2"
        />
        {login.isError && (
          <p role="alert" className="text-sm text-red-400">
            {errorText(login.error)}
          </p>
        )}
        <button
          type="submit"
          disabled={!password || login.isPending}
          className="mt-2 rounded-xl bg-accent py-3 text-lg font-semibold text-slate-900 disabled:opacity-50"
        >
          {login.isPending ? 'Melde an…' : 'Anmelden'}
        </button>
      </form>
    </main>
  );
}
