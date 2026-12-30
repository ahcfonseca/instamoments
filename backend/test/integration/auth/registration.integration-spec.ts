import { createUserSchema } from '@instamoments/validation';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuthModule } from '../../../src/modules/auth/auth.module.js';
import { AuthService } from '../../../src/modules/auth/services/auth.service.js';
import { PasswordService } from '../../../src/modules/auth/services/password.service.js';
import { UsernameReservedError } from '../../../src/modules/users/errors/username-reserved.error.js';
import { testDatabaseUrl } from '../test-database.js';

describe('Account registration', () => {
  const client = new Client({ connectionString: testDatabaseUrl });
  const input = {
    email: 'Morgan@Example.com',
    username: 'Morgan.Test',
    displayName: ' Morgan Test ',
    password: '  Synthetic Test Passphrase  ',
  };
  let fixture: TestingModule;
  let auth: AuthService;

  beforeAll(async () => {
    await client.connect();
    fixture = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        AuthModule,
      ],
    }).compile();
    auth = fixture.get(AuthService);
  });

  afterAll(async () => {
    await fixture?.close();
    await client.end();
  });

  it('stores a normalized account and an Argon2id hash for the exact password', async () => {
    const result = await auth.register(createUserSchema.parse(input));
    expect(result).toStrictEqual({
      id: expect.any(String),
      username: 'morgan.test',
    });

    const { rows } = await client.query<{
      email: string;
      username: string;
      display_name: string;
      password_hash: string;
    }>(
      `SELECT u.email, u.username, u.display_name, c.password_hash
       FROM users u JOIN password_credentials c ON c.user_id = u.id
       WHERE u.id = $1`,
      [result.id],
    );
    expect(rows).toHaveLength(1);
    const account = rows[0]!;
    expect(account.email).toBe('morgan@example.com');
    expect(account.username).toBe(result.username);
    expect(account.display_name).toBe('Morgan Test');

    const hash = account.password_hash;
    expect(hash.startsWith('$argon2id$')).toBe(true);
    const passwords = fixture.get(PasswordService);
    await expect(passwords.verify(input.password, hash)).resolves.toBe(true);
    await expect(passwords.verify(input.password.trim(), hash)).resolves.toBe(
      false,
    );
  });

  it('rejects a reserved username without persisting the account', async () => {
    const reserved = createUserSchema.parse({
      ...input,
      username: 'Admin',
      email: 'reserved@example.com',
    });
    await expect(auth.register(reserved)).rejects.toBeInstanceOf(
      UsernameReservedError,
    );
    const result = await client.query('SELECT 1 FROM users WHERE email = $1', [
      reserved.email,
    ]);
    expect(result.rowCount).toBe(0);
  });
});
