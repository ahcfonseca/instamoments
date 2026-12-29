import { Logger, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '../../../src/config/configure-app.js';
import { testDatabaseUrl } from '../test-database.js';

describe('GraphQL registration conflicts', () => {
  const client = new Client({ connectionString: testDatabaseUrl });
  let app: INestApplication<App>;
  const account = {
    username: 'graphql_maria',
    email: 'graphql.maria@example.com',
    displayName: 'Maria Silva',
    password: 'Synthetic registration passphrase',
  };

  function register(input: typeof account) {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({
        query:
          'mutation Register($input: RegisterInput!) { register(input: $input) { id username } }',
        variables: { input },
      })
      .expect('X-Request-Id', /^[a-f0-9-]{36}$/)
      .expect(200);
  }

  beforeAll(async () => {
    await client.connect();
    const fixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
    const response = await register(account);
    expect(response.body).toEqual({
      data: {
        register: { id: expect.any(String), username: account.username },
      },
    });
  });

  afterAll(async () => {
    await app?.close();
    await client.end();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects invalid input without logging a server error', async () => {
    const log = vi.spyOn(Logger.prototype, 'error');
    const response = await register({ ...account, username: 'ab' });
    expect(response.body).toMatchObject({
      data: null,
      errors: [{ extensions: { code: 'BAD_USER_INPUT' } }],
    });
    expect(log).not.toHaveBeenCalled();
  });

  it.each([
    ['duplicate email', { ...account, username: 'graphql_other' }],
    ['duplicate username', { ...account, email: 'graphql.other@example.com' }],
    [
      'reserved username',
      { ...account, username: 'admin', email: 'graphql.admin@example.com' },
    ],
  ] as const)('returns the same public failure for %s', async (_, input) => {
    const log = vi.spyOn(Logger.prototype, 'error');
    const response = await register(input);
    expect(log).not.toHaveBeenCalled();
    expect(response.body).toStrictEqual({
      data: null,
      errors: [
        {
          message: 'Registration unavailable with these details.',
          path: ['register'],
          locations: [{ line: 1, column: expect.any(Number) }],
          extensions: { code: 'REGISTRATION_UNAVAILABLE' },
        },
      ],
    });
    const result = await client.query(
      `SELECT u.username, u.email, c.user_id IS NOT NULL AS has_credential
       FROM users u LEFT JOIN password_credentials c ON c.user_id = u.id
       WHERE u.username = ANY($1) OR u.email = ANY($2)`,
      [
        [account.username, input.username],
        [account.email, input.email],
      ],
    );
    expect(result.rows).toEqual([
      {
        username: account.username,
        email: account.email,
        has_credential: true,
      },
    ]);
  });
});
