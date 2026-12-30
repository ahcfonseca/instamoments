import { AccountEmailService } from '../../../src/modules/auth/services/account-email.service.js';
import { AccountMailer } from '../../../src/modules/auth/account-mailer.js';
import { SessionService } from '../../../src/modules/auth/services/session.service.js';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi, afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '../../../src/config/configure-app.js';
import { AuthService } from '../../../src/modules/auth/services/auth.service.js';
import { testDatabaseUrl } from '../test-database.js';

describe('Account emails', () => {
  const db = new Client({ connectionString: testDatabaseUrl });
  const email = 'mail.test@example.com';
  const password = ' Synthetic Login Passphrase ';
  const username = 'mail.test';
  let app: INestApplication<App>;
  let id: string;

  const links = new Map<string, string>();
  beforeAll(async () => {
    await db.connect();
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AccountMailer)
      .useValue({
        send(address: string, purpose: string, token: string) {
          links.set(address === email ? purpose : address, token);
        },
      })
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
    id = (
      await app
        .get(AuthService)
        .register({ email, username, password, displayName: 'Mail Test' })
    ).id;
  });
  afterAll(async () => {
    await app?.close();
    await db.end();
  });
  async function mutate(query: string, variables: Record<string, string>) {
    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: 'mutation ' + query, variables })
      .expect(200);
    return response.body as unknown;
  }
  it('rejects expired links and throttles immediate resends', async () => {
    const address = 'expired@example.com';
    const user = await app.get(AuthService).register({
      email: address,
      username: 'expired.test',
      displayName: 'Expired',
      password,
    });
    const expired = links.get(address)!;
    expect(expired).toBeTruthy();
    await db.query(
      'UPDATE email_tokens SET expires_at=now() WHERE user_id=$1',
      [user.id],
    );
    const emails = app.get(AccountEmailService);
    expect(await emails.redeem(expired)).toBe(false);
    expect(await emails.issue(address, 'verify-email')).toBe(false);
  });
  it('verifies only once, even with concurrent clicks', async () => {
    const token = links.get('verify-email')!;
    expect(token).toBeTruthy();
    const verify = () =>
      mutate('($token:String!){verifyEmail(token:$token)}', { token });
    const results = await Promise.all([verify(), verify()]);
    expect(results).toEqual(
      expect.arrayContaining([
        { data: { verifyEmail: true } },
        { data: { verifyEmail: false } },
      ]),
    );
    const session = await app.get(SessionService).create(id);
    expect(
      await app.get(SessionService).findCurrentUser(session.token),
    ).toMatchObject({ emailVerified: true });
  });
  it('keeps requests private, rotates the password and revokes sessions', async () => {
    const sessions = app.get(SessionService);
    const session = await sessions.create(id);
    const query = '($email:String!){requestPasswordReset(email:$email)}';
    for (const address of ['unknown@example.com', email]) {
      expect(await mutate(query, { email: address })).toEqual({
        data: { requestPasswordReset: true },
      });
    }
    await vi.waitFor(() => expect(links.has('reset-password')).toBe(true));
    const token = links.get('reset-password')!;
    expect(
      await mutate('($token:String!){verifyEmail(token:$token)}', { token }),
    ).toEqual({ data: { verifyEmail: false } });
    const next = ' Updated synthetic password ';
    const reset = () =>
      mutate(
        '($token:String!,$password:String!){resetPassword(token:$token,password:$password)}',
        { token, password: next },
      );
    expect(await reset()).toEqual({ data: { resetPassword: true } });
    expect(await reset()).toEqual({ data: { resetPassword: false } });
    expect(await sessions.findCurrentUser(session.token)).toBeNull();
    await expect(
      app.get(AuthService).validateCredentials({ email, password }),
    ).rejects.toThrow();
    await expect(
      app.get(AuthService).validateCredentials({ email, password: next }),
    ).resolves.toMatchObject({ id });
  });
});
