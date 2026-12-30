import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '../../../src/config/configure-app.js';
import { AccountMailer } from '../../../src/modules/auth/account-mailer.js';
import { AccountEmailService } from '../../../src/modules/auth/services/account-email.service.js';
import { AuthService } from '../../../src/modules/auth/services/auth.service.js';
import { SessionService } from '../../../src/modules/auth/services/session.service.js';
import { SessionRepository } from '../../../src/modules/auth/repositories/session.repository.js';
import { InvalidCredentialsError } from '../../../src/modules/auth/errors/invalid-credentials.error.js';
import '../test-database.js';

let app: INestApplication<App>;
const notify = vi.fn();
const password = ' Original test password ';
const next = ' Replacement test password ';
const links = new Map<string, string>();

beforeAll(async () => {
  const fixture = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(AccountMailer)
    .useValue({
      sendPasswordChanged: notify,
      send(email: string, purpose: string, token: string) {
        if (purpose === 'reset-password') links.set(email, token);
      },
    })
    .compile();
  app = fixture.createNestApplication();
  configureApp(app);
  await app.init();
});
afterAll(async () => {
  await app?.close();
});

async function setup(username: string) {
  notify.mockClear();
  const email = username + '@example.com';
  const auth = app.get(AuthService);
  const sessions = app.get(SessionService);
  const { id } = await auth.register({
    email,
    username,
    password,
    displayName: 'Password Test',
  });
  const a = await sessions.create(id);
  const b = await sessions.create(id);
  const emails = app.get(AccountEmailService);
  await emails.issue(email, 'reset-password');
  const link = links.get(email);
  if (!link) throw new Error('Missing test reset link');
  return { auth, sessions, email, a, b, emails, link };
}
async function change(
  token: string,
  currentPassword: string,
  newPassword = next,
) {
  const response = await request(app.getHttpServer())
    .post('/graphql')
    .set('Cookie', 'instamoments_session=' + token)
    .send({
      query:
        'mutation ChangePassword($input:ChangePasswordInput!){changePassword(input:$input)}',
      variables: { input: { currentPassword, newPassword } },
    })
    .expect(200);
  return response.body as unknown;
}
const rejected = {
  data: null,
  errors: [{ extensions: { code: 'PASSWORD_CHANGE_FAILED' } }],
};

it('rejects incorrect or reused passwords without revoking sessions or sending mail', async () => {
  const { sessions, a, b } = await setup('change.invalid');
  expect(await change(a.token, 'wrong')).toMatchObject(rejected);
  expect(await change(a.token, password, password)).toMatchObject({
    errors: [{ extensions: { code: 'BAD_USER_INPUT' } }],
  });
  for (const session of [a, b])
    expect(await sessions.findCurrentUser(session.token)).toBeTruthy();
  expect(notify).not.toHaveBeenCalled();
});

it('preserves only the current session, invalidates pending reset links and replaces the credential', async () => {
  const { auth, sessions, email, a, b, emails, link } =
    await setup('change.valid');
  expect(await change(a.token, password)).toEqual({
    data: { changePassword: true },
  });
  expect(await sessions.findCurrentUser(a.token)).toMatchObject({ email });
  expect(await sessions.findCurrentUser(b.token)).toBeNull();
  expect(await emails.redeem(link, password)).toBe(false);
  await expect(auth.login({ email, password })).rejects.toThrow(
    InvalidCredentialsError,
  );
  await expect(auth.login({ email, password: next })).resolves.toMatchObject({
    user: { username: 'change.valid' },
  });
  expect(notify).toHaveBeenCalledTimes(1);
  expect(notify).toHaveBeenCalledWith(email);
});

it('rolls back the password and reset link when logout occurs before the session lock', async () => {
  const { auth, sessions, email, a, b, emails, link } =
    await setup('change.rollback');
  const repository = app.get(SessionRepository);
  const lock = repository.lockActiveSession.bind(repository);
  const spy = vi
    .spyOn(repository, 'lockActiveSession')
    .mockImplementationOnce(async (tx, userId, id) => {
      await sessions.revoke(a.token);
      return lock(tx, userId, id);
    });
  try {
    expect(await change(a.token, password)).toMatchObject(rejected);
  } finally {
    spy.mockRestore();
  }
  await expect(
    auth.validateCredentials({ email, password }),
  ).resolves.toMatchObject({ username: 'change.rollback' });
  expect(await sessions.findCurrentUser(b.token)).toBeTruthy();
  expect(notify).not.toHaveBeenCalled();
  expect(await emails.redeem(link, next)).toBe(true);
});
