import { Test } from '@nestjs/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../../database/prisma.service.js';
import { EmailAlreadyExistsError } from '../errors/email-already-exists.error.js';
import { UsernameAlreadyExistsError } from '../errors/username-already-exists.error.js';
import { UsersRepository } from './users.repository.js';

describe('UsersRepository.createWithCredential', () => {
  const transaction = vi.fn();
  const input = {
    email: 'alex@example.com',
    username: 'alex',
    displayName: 'Alex',
    passwordHash: 'synthetic-hash',
  };
  let users: UsersRepository;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      providers: [
        UsersRepository,
        { provide: PrismaService, useValue: { db: { transaction } } },
      ],
    }).compile();
    users = fixture.get(UsersRepository);
  });

  it.each([
    ['users_email_key', EmailAlreadyExistsError],
    ['users_username_key', UsernameAlreadyExistsError],
  ] as const)('translates a violation of %s', async (constraint, expected) => {
    transaction.mockRejectedValueOnce({
      kind: 'sql_query',
      sqlState: '23505',
      constraint,
    });
    await expect(users.createWithCredential(input)).rejects.toBeInstanceOf(
      expected,
    );
  });

  it.each([
    { kind: 'sql_query', sqlState: '23505', constraint: 'users_pkey' },
    { kind: 'sql_query', sqlState: '23514', constraint: 'users_email_key' },
    new Error('Connection lost'),
  ])('preserves unrelated failures (%j)', async (error) => {
    transaction.mockRejectedValueOnce(error);
    await expect(users.createWithCredential(input)).rejects.toBe(error);
  });
});
