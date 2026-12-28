import { Test } from '@nestjs/testing';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../database/prisma.service.js';
import { EmailAlreadyExistsError } from './errors/email-already-exists.error.js';
import { UsernameAlreadyExistsError } from './errors/username-already-exists.error.js';
import { UsersService } from './users.service.js';

describe('UsersService.create', () => {
  const transaction = vi.fn();
  const input = {
    email: 'alex@example.com',
    username: 'alex',
    displayName: 'Alex',
    passwordHash: 'synthetic-hash',
  };
  let users: UsersService;

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: { db: { transaction } } },
      ],
    }).compile();
    users = fixture.get(UsersService);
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
    await expect(users.create(input)).rejects.toBeInstanceOf(expected);
  });

  it.each([
    { kind: 'sql_query', sqlState: '23505', constraint: 'users_pkey' },
    { kind: 'sql_query', sqlState: '23514', constraint: 'users_email_key' },
    new Error('Connection lost'),
  ])('preserves unrelated failures (%j)', async (error) => {
    transaction.mockRejectedValueOnce(error);
    await expect(users.create(input)).rejects.toBe(error);
  });
});

describe('UsersService.isUsernameReserved', () => {
  let usersService: UsersService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: {} }],
    }).compile();
    usersService = moduleRef.get(UsersService);
  });

  it.each([
    'admin',
    'api',
    'auth',
    'explore',
    'feed',
    'login',
    'logout',
    'notifications',
    'posts',
    'register',
    'settings',
    'support',
    'SETTINGS',
    'Admin',
  ])('recognizes the reserved username "%s" regardless of case', (username) => {
    expect(usersService.isUsernameReserved(username)).toBe(true);
  });

  it.each(['anderson', 'alex', 'admin123', 'mysettings'])(
    'does not reserve "%s" without an exact match',
    (username) => {
      expect(usersService.isUsernameReserved(username)).toBe(false);
    },
  );
});
