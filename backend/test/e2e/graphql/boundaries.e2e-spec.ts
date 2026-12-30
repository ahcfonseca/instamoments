import { Logger, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getIntrospectionQuery } from 'graphql';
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
import { AuthService } from '../../../src/modules/auth/services/auth.service.js';
import { UsersService } from '../../../src/modules/users/services/users.service.js';

describe('GraphQL request boundaries', () => {
  let app: INestApplication<App>;
  const lookup = vi.fn().mockResolvedValue(null);
  const register = vi.fn();
  const changePassword = vi.fn();
  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(UsersService)
      .useValue({ findPublicProfileByUsername: lookup })
      .overrideProvider(AuthService)
      .useValue({ register, changePassword })
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  function post(body: object) {
    return request(app.getHttpServer()).post('/graphql').send(body);
  }
  const profile = 'publicProfile(username:"maria"){id}';
  const fields = Array.from(
    { length: 5 },
    (_, i) => 'p' + i + ':' + profile,
  ).join(' ');
  const mutation =
    'mutation($input:RegisterInput!){a:register(input:$input){id} b:register(input:$input){id}}';

  it('allows five root fields', async () => {
    const response = await post({ query: '{' + fields + '}' }).expect(200);
    expect(response.body.errors).toBeUndefined();
    expect(lookup).toHaveBeenCalledTimes(5);
  });
  it('keeps standard schema introspection usable in development', async () => {
    const response = await post({ query: getIntrospectionQuery() }).expect(200);
    expect(response.body.data.__schema.queryType.name).toBe('Query');
  });
  it.each([
    ['aliases', '{' + fields + ' extra:' + profile + '}'],
    [
      'fragments',
      '{' +
        fields +
        ' ...Extra} fragment Extra on Query {extra:' +
        profile +
        '}',
    ],
    ['multiple writes', mutation],
    [
      'expanded selections',
      '{publicProfile(username:"maria"){...Many ...Many}} fragment Many on PublicProfile {' +
        'id '.repeat(125) +
        '}',
    ],
  ])('blocks excessive %s before execution', async (_, query) => {
    const response = await post({ query }).expect(400);
    expect(response.body.errors[0]).toMatchObject({
      message: 'Operation exceeds query limits.',
      extensions: { code: 'GRAPHQL_VALIDATION_FAILED' },
    });
    expect(lookup).not.toHaveBeenCalled();
    expect(register).not.toHaveBeenCalled();
  });
  it('limits parser tokens', async () => {
    const response = await post({
      query: '{' + '__typename '.repeat(2000) + '}',
    }).expect(400);
    expect(response.body.errors[0].extensions.code).toBe(
      'GRAPHQL_PARSE_FAILED',
    );
  });
  it('rejects HTTP batching', async () => {
    await post([{ query: '{' + profile + '}' }]).expect(400);
    expect(lookup).not.toHaveBeenCalled();
  });
  it('does not echo sensitive invalid variables', async () => {
    const response = await post({
      query: 'mutation($input:RegisterInput!){register(input:$input){id}}',
      variables: { input: { password: 'private-test-value' } },
    }).expect(400);
    expect(response.text).not.toContain('private-test-value');
    expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    expect(register).not.toHaveBeenCalled();
  });
  it('does not log expected validation errors', async () => {
    const log = vi.spyOn(Logger.prototype, 'error');
    const response = await post({
      query: '{publicProfile(username:"ab"){id}}',
    }).expect(200);
    expect(response.body.errors[0].message).toBe('Invalid username.');
    expect(log).not.toHaveBeenCalled();
  });
  it('rejects password changes without a session cookie before calling the service', async () => {
    const response = await post({
      query:
        'mutation ChangePassword($input: ChangePasswordInput!) { changePassword(input: $input) }',
      variables: {
        input: {
          currentPassword: 'Synthetic current password',
          newPassword: 'Synthetic replacement password',
        },
      },
    }).expect(200);
    expect(response.body).toMatchObject({
      data: null,
      errors: [
        {
          message: 'Please sign in to continue.',
          extensions: { code: 'UNAUTHENTICATED' },
        },
      ],
    });
    expect(changePassword).not.toHaveBeenCalled();
  });

  it('masks unexpected errors and logs only safe context', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    lookup.mockRejectedValueOnce(new Error('private-test-value'));
    const response = await post({ query: '{' + profile + '}' }).expect(200);
    expect(response.body.errors[0]).toMatchObject({
      message: 'Internal server error.',
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    });
    expect(response.text).not.toContain('private-test-value');
    expect(log.mock.calls).toEqual([
      [
        {
          event: 'graphql.execution.failed',
          field: 'publicProfile',
          requestId: response.headers['x-request-id'],
        },
      ],
    ]);
  });
});
