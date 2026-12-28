import {
  Controller,
  Get,
  type INestApplication,
  Post,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Response } from 'express';
import request from 'supertest';
import { vi } from 'vitest';
import { configureApp } from '../../../src/config/configure-app.js';

@Controller()
class HttpProbe {
  @Post('profiles/:username')
  profile(@Res() response: Response) {
    response.json({ requestId: response.locals.requestId });
  }

  @Get('unavailable')
  unavailable() {
    throw new ServiceUnavailableException();
  }

  @Get('disconnect')
  disconnect(@Res() response: Response) {
    response.destroy();
  }
}

describe('HTTP request logging', () => {
  let app: INestApplication;
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      controllers: [HttpProbe],
    }).compile();
    app = fixture.createNestApplication();
    app.useLogger(logger);
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('correlates concurrent responses without logging private input', async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        request(app.getHttpServer())
          .post(`/profiles/private-${index}?token=private-query`)
          .set('X-Request-Id', 'private-id')
          .set('Authorization', 'Bearer private-token')
          .set('Cookie', 'session=private-cookie')
          .send({ password: 'private-password' })
          .expect(201),
      ),
    );
    const ids = responses.map((res) => res.headers['x-request-id']);
    expect(new Set(ids).size).toBe(responses.length);
    expect(logger.log).toHaveBeenCalledTimes(responses.length);
    for (const res of responses) {
      const requestId = res.headers['x-request-id'];
      expect(requestId).toMatch(/^[a-f0-9-]{36}$/);
      expect(res.body.requestId).toBe(requestId);
      expect(logger.log).toHaveBeenCalledWith(
        'HTTP request completed',
        {
          event: 'http.request.completed',
          method: 'POST',
          route: '/profiles/:username',
          statusCode: 201,
          requestId,
          durationMs: expect.any(Number),
        },
        'HTTP',
      );
    }
    expect(JSON.stringify(logger.log.mock.calls)).not.toContain('private-');
  });

  it('warns on a missing route without recording the URL', async () => {
    const res = await request(app.getHttpServer())
      .get('/private-path')
      .expect(404);
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
      'HTTP request completed',
      expect.objectContaining({
        statusCode: 404,
        route: null,
        requestId: res.headers['x-request-id'],
      }),
      'HTTP',
    );
  });

  it('logs server errors with the response ID', async () => {
    const res = await request(app.getHttpServer())
      .get('/unavailable')
      .expect(503);
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      'HTTP request completed',
      expect.objectContaining({
        statusCode: 503,
        requestId: res.headers['x-request-id'],
      }),
      'HTTP',
    );
  });

  it('distinguishes a premature disconnect from a successful response', async () => {
    await expect(
      request(app.getHttpServer()).get('/disconnect'),
    ).rejects.toThrow();
    await vi.waitFor(() => {
      expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
        'HTTP request aborted',
        expect.objectContaining({
          event: 'http.request.aborted',
          statusCode: null,
        }),
        'HTTP',
      );
    });
  });
});
