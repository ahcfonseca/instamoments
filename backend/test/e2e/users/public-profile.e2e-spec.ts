import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '../../../src/config/configure-app.js';
import { UsersService } from '../../../src/modules/users/services/users.service.js';

describe('Public profile GraphQL query', () => {
  let app: INestApplication<App>;
  const lookup = vi.fn<UsersService['findPublicProfileByUsername']>();

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(UsersService)
      .useValue({ findPublicProfileByUsername: lookup })
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    lookup.mockReset();
  });

  afterAll(async () => {
    await app?.close();
  });

  function query(document: string, status: number) {
    return request(app.getHttpServer())
      .post('/graphql')
      .send({ query: document })
      .expect(status)
      .expect('X-Request-Id', /^[a-f0-9-]{36}$/);
  }

  it('returns null without errors for a missing profile', async () => {
    lookup.mockResolvedValue(null);
    const response = await query(
      '{ publicProfile(username: "Maria") { username } }',
      200,
    );
    expect(response.body).toEqual({ data: { publicProfile: null } });
    expect(lookup).toHaveBeenCalledWith('maria');
  });

  it('reports invalid input during execution without a lookup', async () => {
    const response = await query(
      '{ publicProfile(username: "ab") { username } }',
      200,
    );
    expect(response.body).toMatchObject({
      data: { publicProfile: null },
      errors: [
        { path: ['publicProfile'], extensions: { code: 'BAD_USER_INPUT' } },
      ],
    });
    expect(lookup).not.toHaveBeenCalled();
  });

  it.each([
    '{ publicProfile(username: "maria") { username email } }',
    '{ publicProfile { username } }',
  ])('rejects invalid documents before lookup: %s', async (document) => {
    const response = await query(document, 400);
    expect(response.body).not.toHaveProperty('data');
    expect(response.body).toMatchObject({
      errors: [{ extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } }],
    });
    expect(lookup).not.toHaveBeenCalled();
  });
});
