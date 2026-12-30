import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { Client } from 'pg';
import { testDatabaseUrl } from '../test-database.js';
import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '../../../src/config/configure-app.js';
import { AuthService } from '../../../src/modules/auth/services/auth.service.js';
import { SessionService } from '../../../src/modules/auth/services/session.service.js';
import type { ActiveSessionConnection } from '../../../src/modules/auth/types/active-session.js';

let app: INestApplication<App>;
const db = new Client({ connectionString: testDatabaseUrl });
const password = 'Synthetic Device Test Password';
const email = 'devices@example.com';
let userId: string;
let foreign: string;
let current: string;
const list =
  'query($first:Int!,$after:String){activeSessions(first:$first,after:$after){nodes{id browser deviceType operatingSystem isCurrent createdAt} hasNextPage endCursor}}';
const one = 'mutation($id:ID!){revokeSession(sessionId:$id)}';
const all = 'mutation{revokeOtherSessions}';
function post(token: string, query: string, variables: object = {}) {
  return request(app.getHttpServer())
    .post('/graphql')
    .set('Cookie', 'instamoments_session=' + token)
    .send({ query, variables })
    .expect(200);
}
async function page(token: string, first = 50, after?: string) {
  const response = await post(token, list, { first, after });
  expect(response.body.errors).toBeUndefined();
  return response.body.data.activeSessions as ActiveSessionConnection;
}
beforeAll(async () => {
  await db.connect();
  const fixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  app = fixture.createNestApplication();
  configureApp(app);
  await app.init();
  const auth = app.get(AuthService);
  userId = (
    await auth.register({
      email,
      password,
      username: 'devices',
      displayName: 'Devices',
    })
  ).id;
  const other = await auth.register({
    email: 'separate@example.com',
    password,
    username: 'separate',
    displayName: 'Separate',
  });
  foreign = (await app.get(SessionService).create(other.id)).token;
  const response = await request(app.getHttpServer())
    .post('/graphql')
    .set('X-Device-Browser', 'Firefox')
    .set('X-Device-OS', 'Linux')
    .set('X-Device-Type', 'tablet')
    .send({
      query: 'mutation($input:LoginInput!){login(input:$input){id}}',
      variables: { input: { email, password } },
    })
    .expect(200);
  current = String(response.headers['set-cookie']?.[0])
    .split(';')[0]!
    .split('=')[1]!;
  expect(current).toHaveLength(43);
});
afterAll(async () => {
  await app?.close();
  await db.end();
});

it('requires a session and bounds page size and cursors', async () => {
  for (const query of [all, list, one]) {
    const r = await post('', query, { first: 5, id: userId });
    expect(r.body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  }
  for (const vars of [
    { first: 0 },
    { first: 51 },
    { first: 2, after: 'invalid' },
  ]) {
    expect(
      (await post(current, list, vars)).body.errors[0].extensions.code,
    ).toBe('BAD_USER_INPUT');
  }
});

it('isolates accounts, excludes inactive sessions and supports pagination after revocation', async () => {
  const sessions = app.get(SessionService);
  const expired = await sessions.create(userId);
  const stale = await sessions.findActiveSession(expired.token);
  await db.query('UPDATE sessions SET expires_at=now() WHERE id=$1', [
    stale!.id,
  ]);

  await sessions.create(userId);
  await sessions.create(userId);
  const first = await page(current, 1);
  expect(first.hasNextPage).toBe(true);
  expect(first.nodes).toHaveLength(1);
  expect(first.nodes[0]).toMatchObject({
    browser: 'Firefox',
    operatingSystem: 'Linux',
    deviceType: 'tablet',
    isCurrent: true,
  });
  expect(
    (await post(current, one, { id: first.nodes[0]!.id })).body.data
      .revokeSession,
  ).toBe(false);
  const second = await page(current, 1, first.endCursor!);
  expect(second.hasNextPage).toBe(true);
  expect(second.nodes[0]).toMatchObject({
    browser: null,
    deviceType: null,
    isCurrent: false,
  });
  const id = second.nodes[0]!.id;
  expect((await post(foreign, one, { id })).body.data.revokeSession).toBe(
    false,
  );
  expect((await post(current, one, { id })).body.data.revokeSession).toBe(true);
  expect((await post(current, one, { id })).body.data.revokeSession).toBe(
    false,
  );
  const last = await page(current, 1, second.endCursor!);
  expect(last.hasNextPage).toBe(false);
  expect(last.nodes).toHaveLength(1);
  expect(last.nodes[0]!.isCurrent).toBe(false);
  expect(last.nodes[0]!.id).not.toBe(id);
  expect((await page(current)).nodes.map((item) => item.isCurrent)).toEqual([
    true,
    false,
  ]);
});
it('revokes every other session for the caller only', async () => {
  const sessions = app.get(SessionService);
  const others = await Promise.all([
    sessions.create(userId),
    sessions.create(userId),
  ]);
  expect((await post(current, all)).body.data.revokeOtherSessions).toBe(true);
  for (const other of others)
    expect(await sessions.findActiveSession(other.token)).toBeNull();
  for (const token of [current, foreign])
    expect((await page(token)).nodes).toHaveLength(1);
});
