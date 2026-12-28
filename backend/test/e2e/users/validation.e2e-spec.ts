import { createUserSchema, type CreateUserDto } from '@instamoments/validation';
import { Body, Controller, Post, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../../../src/config/configure-app.js';

// Test-only route to exercise the global pipe without exposing a product REST API.
@Controller()
class ValidationProbe {
  @Post()
  validate(@Body({ schema: createUserSchema }) input: CreateUserDto) {
    return { displayName: input.displayName };
  }
}

describe('Registration input validation', () => {
  let app: INestApplication;
  const input = {
    email: 'alex@example.com',
    username: 'alex',
    displayName: ' Alex ',
    password: 'example passphrase',
  };

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      controllers: [ValidationProbe],
    }).compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('passes the transformed value to the handler', async () => {
    await request(app.getHttpServer())
      .post('/')
      .send(input)
      .expect(201, { displayName: 'Alex' });
  });

  it.each([{ isAdmin: true }, { username: 'a..b' }, { password: 'secret' }])(
    'rejects invalid input without echoing passwords (case %#)',
    async (changes) => {
      const body = { ...input, ...changes };
      const response = await request(app.getHttpServer())
        .post('/')
        .send(body)
        .expect(400);
      expect(response.text).not.toContain(body.password);
    },
  );
});
