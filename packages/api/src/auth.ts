import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { AuthSession, Device } from '@shoppinglist/core';
import type { ShoppingDb } from './db.js';

export interface AuthOptions {
  /** Gemeinsames Passwort für alle Geräte. */
  password: string;
  /** Cookie nur über HTTPS senden (Produktion). Default: false. */
  secureCookie?: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    /** ID der Geräte-Sitzung, null wenn nicht angemeldet. */
    sessionId: string | null;
  }
}

export const SESSION_COOKIE = 'sl_session';
/** 400 Tage — die Obergrenze, die Browser für Cookies zulassen. */
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
/** Cookie höchstens einmal täglich erneuern; so läuft es bei Nutzung nie ab. */
const RENEW_AFTER_MS = 24 * 60 * 60 * 1000;
/** Brute-Force-Bremse: nach 10 Fehlversuchen ist der Login 15 Minuten gesperrt. */
const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;

const PUBLIC_ROUTES = new Set(['/api/auth/login', '/api/auth/session']);

const sha256 = (value: string) => createHash('sha256').update(value).digest();

function readCookie(header: string | undefined, name: string): string | undefined {
  for (const part of header?.split(';') ?? []) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

/**
 * Geräte-Anmeldung: einmal Passwort eingeben, danach hält ein langlebiges,
 * sich selbst erneuerndes Cookie das Gerät dauerhaft angemeldet.
 * Ohne `opts` bleibt die API offen und meldet `authRequired: false`.
 */
export function registerAuth(app: FastifyInstance, db: ShoppingDb, opts?: AuthOptions): void {
  app.decorateRequest('sessionId', null);

  if (!opts) {
    app.get('/api/auth/session', async (): Promise<AuthSession> => {
      return { authRequired: false, authenticated: true };
    });
    return;
  }

  const { password, secureCookie = false } = opts;
  // Fingerabdruck des Passworts: ein neues Passwort meldet alle Geräte ab.
  const epoch = scryptSync(password, 'shoppinglist-session-epoch', 16).toString('hex');
  db.deleteSessionsExceptEpoch(epoch);

  const cookieAttrs = `Path=/; HttpOnly; SameSite=Lax${secureCookie ? '; Secure' : ''}`;
  const setCookie = (reply: FastifyReply, token: string) =>
    reply.header(
      'set-cookie',
      `${SESSION_COOKIE}=${token}; ${cookieAttrs}; Max-Age=${MAX_AGE_SECONDS}`,
    );
  const clearCookie = (reply: FastifyReply) =>
    reply.header('set-cookie', `${SESSION_COOKIE}=; ${cookieAttrs}; Max-Age=0`);

  let failures: number[] = [];

  // Entscheidet anhand der gematchten Route (nicht der rohen URL), damit sich der
  // Schutz nicht über URL-Kodierung umgehen lässt.
  app.addHook('onRequest', async (req, reply) => {
    const route = req.routeOptions.url;
    if (!route?.startsWith('/api/')) return;

    const token = readCookie(req.headers.cookie, SESSION_COOKIE);
    const session = token ? db.findSession(sha256(token).toString('hex')) : undefined;
    if (token && session) {
      req.sessionId = session.id;
      if (Date.now() - Date.parse(session.lastSeenAt) > RENEW_AFTER_MS) {
        db.touchSession(session.id);
        setCookie(reply, token);
      }
      return;
    }
    if (PUBLIC_ROUTES.has(route)) return;
    return reply.code(401).send({ error: 'Nicht angemeldet' });
  });

  app.get('/api/auth/session', async (req): Promise<AuthSession> => {
    return { authRequired: true, authenticated: req.sessionId !== null };
  });

  app.post<{ Body: { password?: unknown } }>('/api/auth/login', async (req, reply) => {
    const now = Date.now();
    failures = failures.filter((t) => now - t < FAILURE_WINDOW_MS);
    if (failures.length >= MAX_FAILURES) {
      return reply
        .code(429)
        .send({ error: 'Zu viele Fehlversuche. Bitte später erneut versuchen.' });
    }

    const given = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!timingSafeEqual(sha256(given), sha256(password))) {
      failures.push(now);
      return reply.code(401).send({ error: 'Falsches Passwort' });
    }

    const token = randomBytes(32).toString('base64url');
    db.createSession({
      tokenHash: sha256(token).toString('hex'),
      epoch,
      userAgent: req.headers['user-agent']?.slice(0, 300) ?? null,
    });
    setCookie(reply, token);
    const body: AuthSession = { authRequired: true, authenticated: true };
    return body;
  });

  app.get('/api/auth/devices', async (req): Promise<Device[]> => {
    return db.listSessions().map((s) => ({ ...s, current: s.id === req.sessionId }));
  });

  // Gerät abmelden — das eigene (Logout) oder ein anderes (z. B. verlorenes Handy).
  app.delete<{ Params: { id: string } }>('/api/auth/devices/:id', async (req, reply) => {
    if (!db.deleteSession(req.params.id)) {
      return reply.code(404).send({ error: 'Gerät nicht gefunden' });
    }
    if (req.params.id === req.sessionId) clearCookie(reply);
    return reply.code(204).send();
  });
}
