import { createHash } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '../../../src/config/configure-app.js';
import { AuthService } from '../../../src/modules/auth/services/auth.service.js';
import { testDatabaseUrl } from '../test-database.js';

describe('Login and session persistence', () => {
  const db = new Client({ connectionString: testDatabaseUrl });
  const email = 'login.test@example.com';
  const password = ' Synthetic Login Passphrase ';
  const username = 'login.test';
  let app: INestApplication<App>;
  let id: string;

  function login(address: string, secret: string) {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({
        query:
          'mutation Login($input: LoginInput!) { login(input: $input) { id username } }',
        variables: { input: { email: address, password: secret } },
      })
      .expect(200);
  }

  beforeAll(async () => {
    await db.connect();
    const fixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
    id = (
      await app
        .get(AuthService)
        .register({ email, username, password, displayName: 'Login Test' })
    ).id;
  });

  afterAll(async () => {
    await app?.close();
    await db.end();
  });

  it('returns the same failure for unknown email and wrong password without creating a session', async () => {
    for (const address of [email, 'unknown.login@example.com']) {
      const response = await login(address, password.trim());
      expect(response.body.errors?.[0]).toMatchObject({
        message: 'Invalid email or password.',
        extensions: { code: 'INVALID_CREDENTIALS' },
      });
      expect(response.headers['set-cookie']).toBeUndefined();
    }
    expect(
      (await db.query('SELECT id FROM sessions WHERE user_id = $1', [id]))
        .rowCount,
    ).toBe(0);
  });

  it('issues a fresh HttpOnly cookie per login and persists only the digest', async () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 2; i++) {
      const response = await login(email.toUpperCase(), password);
      expect(response.body).toEqual({ data: { login: { id, username } } });
      const cookie = String(response.headers['set-cookie']?.[0]);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain('Path=/');
      expect(cookie).toContain('Expires=');
      const token = /^instamoments_session=([A-Za-z0-9_-]{43});/.exec(
        cookie,
      )?.[1];
      if (!token) throw new Error('Missing session token');
      tokens.add(token);
      const digest = createHash('sha256').update(token).digest('hex');
      const rows = await db.query(
        'SELECT expires_at, revoked_at FROM sessions WHERE user_id = $1 AND token_hash = $2',
        [id, digest],
      );
      expect(rows.rowCount).toBe(1);
      expect(rows.rows[0].revoked_at).toBeNull();
      expect(rows.rows[0].expires_at.getTime()).toBeGreaterThan(
        Date.now() + 6 * 86400000,
      );
    }
    expect(tokens.size).toBe(2);
  });

  function me(cookie?: string) {
    const call = request(app.getHttpServer()).post('/graphql');
    if (cookie) call.set('Cookie', cookie);
    return call
      .send({ query: 'query Me { me { id username displayName email } }' })
      .expect(200);
  }

  it('does not identify a visitor with missing, malformed or unknown credentials', async () => {
    for (const cookie of [
      undefined,
      'instamoments_session=invalid',
      'instamoments_session=' + 'x'.repeat(43),
    ]) {
      expect((await me(cookie)).body).toEqual({ data: { me: null } });
    }
  });

  it('returns the owner only while the session is active', async () => {
    const response = await login(email, password);
    const cookie = String(response.headers['set-cookie']?.[0]).split(';')[0];
    if (!cookie) throw new Error('Missing session cookie');
    const digest = createHash('sha256')
      .update(cookie.slice('instamoments_session='.length))
      .digest('hex');
    const active = await me('other=value; ' + cookie);
    expect(active.body).toEqual({
      data: { me: { id, email, username, displayName: 'Login Test' } },
    });
    expect(active.headers['cache-control']).toContain('no-store');
    expect((await me(cookie + '; ' + cookie)).body).toEqual({
      data: { me: null },
    });
    await db.query(
      'UPDATE sessions SET revoked_at = now() WHERE token_hash = $1',
      [digest],
    );
    expect((await me(cookie)).body).toEqual({ data: { me: null } });
    await db.query(
      'UPDATE sessions SET revoked_at = NULL, expires_at = now() WHERE token_hash = $1',
      [digest],
    );
    expect((await me(cookie)).body).toEqual({ data: { me: null } });
  });

  function logout(cookie?: string) {
    const call = request(app.getHttpServer()).post('/graphql');
    if (cookie) call.set('Cookie', cookie);
    return call.send({ query: 'mutation Logout { logout }' }).expect(200);
  }

  it('revokes only the submitted session and safely handles a repeated sign-out', async () => {
    const first = await login(email, password);
    const second = await login(email, password);
    const current = String(first.headers['set-cookie']?.[0]).split(';')[0];
    const other = String(second.headers['set-cookie']?.[0]).split(';')[0];
    if (!current || !other) throw new Error('Expected two session cookies');
    expect((await me(current)).body.data.me.id).toBe(id);
    for (const cookie of [
      current,
      current,
      undefined,
      'instamoments_session=invalid',
    ]) {
      const result = await logout(cookie);
      expect(result.body).toEqual({ data: { logout: true } });
      const cleared = String(result.headers['set-cookie']?.[0]);
      expect(cleared).toMatch(/^instamoments_session=;/);
      expect(cleared).toContain('Expires=Thu, 01 Jan 1970');
      expect(cleared).toContain('HttpOnly');
      expect((await me(current)).body).toEqual({ data: { me: null } });
      expect((await me(other)).body.data.me.id).toBe(id);
    }
    const digest = createHash('sha256')
      .update(current.slice('instamoments_session='.length))
      .digest('hex');
    const revoked = await db.query(
      'SELECT revoked_at FROM sessions WHERE token_hash = $1',
      [digest],
    );
    expect(revoked.rows[0].revoked_at).toBeInstanceOf(Date);
  });
});
