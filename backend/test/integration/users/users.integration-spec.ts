import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EmailAlreadyExistsError } from '../../../src/modules/users/errors/email-already-exists.error.js';
import { UsernameAlreadyExistsError } from '../../../src/modules/users/errors/username-already-exists.error.js';
import { UsersModule } from '../../../src/modules/users/users.module.js';
import { UsersService } from '../../../src/modules/users/services/users.service.js';
import { testDatabaseUrl } from '../test-database.js';

describe('User persistence', () => {
  const client = new Client({ connectionString: testDatabaseUrl });
  let fixture: TestingModule;
  let users: UsersService;

  beforeAll(async () => {
    await client.connect();
    fixture = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        UsersModule,
      ],
    }).compile();
    users = fixture.get(UsersService);
  });

  afterAll(async () => {
    await fixture?.close();
    await client.end();
  });

  function account(username: string) {
    return {
      username,
      email: username + '@example.com',
      displayName: 'Test User',
      passwordHash: 'synthetic-hash',
    };
  }

  describe('Public profile lookup', () => {
    const input = account('profile.test');
    let id: string;

    beforeAll(async () => {
      id = (await users.create(input)).id;
    });

    it.each(['profile.test', 'Profile.Test', 'PROFILE.TEST'])(
      'returns only public fields for %s',
      async (username) => {
        await expect(
          users.findPublicProfileByUsername(username),
        ).resolves.toStrictEqual({
          id,
          username: input.username,
          displayName: input.displayName,
        });
      },
    );

    it('returns null for an unknown username', async () => {
      await expect(
        users.findPublicProfileByUsername('missing.profile'),
      ).resolves.toBeNull();
    });
  });

  async function find(username: string) {
    const result = await client.query(
      'SELECT u.id, u.email, u.display_name, c.password_hash FROM users u LEFT JOIN password_credentials c ON c.user_id = u.id WHERE u.username = $1',
      [username],
    );
    return result.rows;
  }

  it('commits both records and returns only the public identifiers', async () => {
    const input = account('alex');
    const result = await users.create(input);
    expect(result).toEqual({
      id: expect.any(String),
      username: input.username,
    });
    expect(await find(input.username)).toEqual([
      {
        id: result.id,
        email: input.email,
        display_name: input.displayName,
        password_hash: input.passwordHash,
      },
    ]);
  });

  it.each([
    ['email', EmailAlreadyExistsError],
    ['username', UsernameAlreadyExistsError],
  ] as const)('rejects a duplicate %s', async (field, expected) => {
    const first = account('original_' + field);
    const second = account('other_' + field);
    await users.create(first);
    await expect(
      users.create({ ...second, [field]: first[field] }),
    ).rejects.toBeInstanceOf(expected);
    expect(await find(first.username)).toHaveLength(1);
  });

  it.each(['email', 'username'] as const)(
    'enforces lowercase %s in PostgreSQL',
    async (field) => {
      const input = account('lower_' + field);
      await expect(
        users.create({ ...input, [field]: input[field].toUpperCase() }),
      ).rejects.toThrow();
      expect(await find(input.username)).toHaveLength(0);
    },
  );

  it('rolls back the user when the credential insert fails', async () => {
    const input = account('rollback');
    await expect(
      users.create({ ...input, passwordHash: 'reject-this-test-hash' }),
    ).rejects.toThrow();
    expect(await find(input.username)).toHaveLength(0);
  });

  it('deletes the credential with its owner', async () => {
    const user = await users.create(account('cascade'));
    expect((await find(user.username))[0].password_hash).toBe('synthetic-hash');
    await client.query('DELETE FROM users WHERE id = $1', [user.id]);
    expect(
      (
        await client.query(
          'SELECT 1 FROM password_credentials WHERE user_id = $1',
          [user.id],
        )
      ).rowCount,
    ).toBe(0);
  });

  it('allows only one concurrent registration per username', async () => {
    const input = account('concurrent');
    const results = await Promise.allSettled([
      users.create(input),
      users.create({ ...input, email: 'second@example.com' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    const failure = results.find((result) => result.status === 'rejected');
    expect(failure?.reason).toBeInstanceOf(UsernameAlreadyExistsError);
    expect(await find(input.username)).toHaveLength(1);
  });
});
