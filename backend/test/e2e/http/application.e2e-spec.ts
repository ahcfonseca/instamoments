import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import { configureApp } from '../../../src/config/configure-app.js';

describe('Application HTTP boundary', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it.each(['/hello/world', '/unknown-route'])(
    'returns 404 with a request ID for GET %s',
    async (path) => {
      await request(app.getHttpServer())
        .get(path)
        .expect(404)
        .expect('X-Request-Id', /^[a-f0-9-]{36}$/);
    },
  );

  afterAll(async () => {
    await app?.close();
  });
});
