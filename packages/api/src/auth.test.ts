import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import type { AuthSession, Device } from '@shoppinglist/core';
import { buildApp } from './app.js';
import { createDb, type ShoppingDb } from './db.js';

const PASSWORD = 'geheim-123';
let app: FastifyInstance;
let db: ShoppingDb;

function start(password = PASSWORD): void {
  app = buildApp({ db, serveStatic: false, auth: { password, secureCookie: true } }).app;
}

/** Meldet ein Gerät an und liefert den Cookie-Header für Folgeanfragen. */
async function login(userAgent = 'vitest'): Promise<string> {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    headers: { 'user-agent': userAgent },
    payload: { password: PASSWORD },
  });
  expect(res.statusCode).toBe(200);
  return String(res.headers['set-cookie']).split(';')[0]!;
}

beforeEach(() => {
  db = createDb(':memory:');
  start();
});

afterEach(async () => {
  vi.useRealTimers();
  await app.close();
  db.close();
});

describe('Auth', () => {
  it('sperrt die API ohne Anmeldung', async () => {
    for (const url of ['/api/items', '/api/categories', '/api/auth/devices', '/%61pi/items']) {
      const res = await app.inject({ method: 'GET', url });
      expect([401, 404], url).toContain(res.statusCode);
      expect(res.body, url).not.toContain('"id"');
    }
    expect((await app.inject({ method: 'GET', url: '/api/items' })).statusCode).toBe(401);
    const post = await app.inject({
      method: 'POST',
      url: '/api/items',
      payload: { name: 'Milch' },
    });
    expect(post.statusCode).toBe(401);
  });

  it('meldet den Status ohne Cookie als nicht angemeldet', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/auth/session' });
    expect(res.json<AuthSession>()).toEqual({ authRequired: true, authenticated: false });
  });

  it('lehnt ein falsches Passwort ab', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { password: 'falsch' },
    });
    expect(res.statusCode).toBe(401);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('setzt nach dem Login ein langlebiges, geschütztes Cookie', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { password: PASSWORD },
    });
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain(`Max-Age=${400 * 24 * 60 * 60}`);

    const list = await app.inject({
      method: 'GET',
      url: '/api/items',
      headers: { cookie: cookie.split(';')[0]! },
    });
    expect(list.statusCode).toBe(200);
  });

  it('bleibt über einen Neustart hinweg angemeldet', async () => {
    const cookie = await login();
    await app.close();
    start();
    const res = await app.inject({ method: 'GET', url: '/api/auth/session', headers: { cookie } });
    expect(res.json<AuthSession>().authenticated).toBe(true);
  });

  it('erneuert das Cookie bei Nutzung, aber höchstens einmal täglich', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    const cookie = await login();

    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'));
    const sameDay = await app.inject({ method: 'GET', url: '/api/items', headers: { cookie } });
    expect(sameDay.headers['set-cookie']).toBeUndefined();

    vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
    const later = await app.inject({ method: 'GET', url: '/api/items', headers: { cookie } });
    expect(later.statusCode).toBe(200);
    expect(String(later.headers['set-cookie'])).toContain(`${cookie}; `);
  });

  it('meldet alle Geräte ab, wenn das Passwort geändert wird', async () => {
    const cookie = await login();
    await app.close();
    start('neues-passwort');
    const res = await app.inject({ method: 'GET', url: '/api/items', headers: { cookie } });
    expect(res.statusCode).toBe(401);
  });

  it('listet Geräte und meldet ein einzelnes ab', async () => {
    const phone = await login('Handy');
    const laptop = await login('Laptop');

    const devices = (
      await app.inject({ method: 'GET', url: '/api/auth/devices', headers: { cookie: laptop } })
    ).json<Device[]>();
    expect(devices).toHaveLength(2);
    expect(devices.find((d) => d.current)?.userAgent).toBe('Laptop');
    expect(JSON.stringify(devices)).not.toContain(phone.split('=')[1]!);

    const lost = devices.find((d) => d.userAgent === 'Handy')!;
    const del = await app.inject({
      method: 'DELETE',
      url: `/api/auth/devices/${lost.id}`,
      headers: { cookie: laptop },
    });
    expect(del.statusCode).toBe(204);

    const asPhone = await app.inject({
      method: 'GET',
      url: '/api/items',
      headers: { cookie: phone },
    });
    expect(asPhone.statusCode).toBe(401);
    const asLaptop = await app.inject({
      method: 'GET',
      url: '/api/items',
      headers: { cookie: laptop },
    });
    expect(asLaptop.statusCode).toBe(200);
  });

  it('sperrt den Login nach zu vielen Fehlversuchen', async () => {
    for (let i = 0; i < 10; i++) {
      await app.inject({ method: 'POST', url: '/api/auth/login', payload: { password: 'x' } });
    }
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { password: PASSWORD },
    });
    expect(res.statusCode).toBe(429);
  });

  it('läuft ohne Passwort offen und meldet das im Status', async () => {
    await app.close();
    app = buildApp({ db, serveStatic: false }).app;
    const session = await app.inject({ method: 'GET', url: '/api/auth/session' });
    expect(session.json<AuthSession>()).toEqual({ authRequired: false, authenticated: true });
    expect((await app.inject({ method: 'GET', url: '/api/items' })).statusCode).toBe(200);
  });
});
