import { AccountEmailService } from './account-email.service.js';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UsernameReservedError } from '../../users/errors/username-reserved.error.js';
import { UsersService } from '../../users/services/users.service.js';
import { AuthService } from './auth.service.js';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error.js';
import { SessionService } from './session.service.js';
import { PasswordService } from './password.service.js';

import { PrismaService } from '../../../database/prisma.service.js';
import { EmailTokenRepository } from '../repositories/email-token.repository.js';
import { SessionRepository } from '../repositories/session.repository.js';
import { PasswordCredentialRepository } from '../repositories/password-credential.repository.js';

const persistenceProviders = [
  PrismaService,
  EmailTokenRepository,
  SessionRepository,
  PasswordCredentialRepository,
].map((provide) => ({ provide, useValue: {} }));

describe('AuthService.validateCredentials', () => {
  const input = {
    email: 'alex@example.com',
    password: ' Synthetic passphrase ',
  };
  const user = { id: '1', username: 'alex', passwordHash: 'stored-hash' };
  const findLoginByEmail = vi.fn<UsersService['findLoginByEmail']>();
  const hash = vi.fn<PasswordService['hash']>();
  const verify = vi.fn<PasswordService['verify']>();
  let auth: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    hash.mockResolvedValue('dummy-hash');
    findLoginByEmail.mockResolvedValue(user);
    const fixture = await Test.createTestingModule({
      providers: [
        ...persistenceProviders,
        { provide: AccountEmailService, useValue: { issue: async () => true } },
        AuthService,
        { provide: SessionService, useValue: { create: vi.fn() } },
        { provide: UsersService, useValue: { findLoginByEmail } },
        { provide: PasswordService, useValue: { hash, verify } },
      ],
    }).compile();
    await fixture.init();
    auth = fixture.get(AuthService);
  });

  it('verifies the exact password and returns only the account identity', async () => {
    verify.mockResolvedValue(true);
    await expect(auth.validateCredentials(input)).resolves.toStrictEqual({
      id: user.id,
      username: user.username,
    });
    expect(findLoginByEmail).toHaveBeenCalledWith(input.email);
    expect(verify).toHaveBeenCalledWith(input.password, user.passwordHash);
  });

  it('rejects an incorrect password', async () => {
    verify.mockResolvedValue(false);
    await expect(auth.validateCredentials(input)).rejects.toThrow(
      InvalidCredentialsError,
    );
  });

  it('reuses the dummy hash and always rejects missing credentials', async () => {
    findLoginByEmail.mockResolvedValue(null);
    for (const matches of [false, true]) {
      verify.mockResolvedValueOnce(matches);
      await expect(auth.validateCredentials(input)).rejects.toThrow(
        InvalidCredentialsError,
      );
    }
    expect(hash).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls).toEqual([
      [input.password, 'dummy-hash'],
      [input.password, 'dummy-hash'],
    ]);
  });

  it('propagates database failures without reporting a password mismatch', async () => {
    const error = new Error('Database unavailable');
    findLoginByEmail.mockRejectedValue(error);
    await expect(auth.validateCredentials(input)).rejects.toBe(error);
    expect(verify).not.toHaveBeenCalled();
  });
});

describe('AuthService.register', () => {
  const input = {
    username: 'alex',
    email: 'alex@example.com',
    displayName: 'Alex',
    password: ' synthetic passphrase ',
  };
  const users = {
    isUsernameReserved: vi.fn<UsersService['isUsernameReserved']>(),
    create: vi.fn<UsersService['create']>(),
  };
  const hash = vi.fn<PasswordService['hash']>();
  let auth: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    users.isUsernameReserved.mockReturnValue(false);
    hash.mockResolvedValue('synthetic-hash');
    const fixture = await Test.createTestingModule({
      providers: [
        ...persistenceProviders,
        { provide: AccountEmailService, useValue: { issue: async () => true } },
        AuthService,
        { provide: SessionService, useValue: { create: vi.fn() } },
        { provide: UsersService, useValue: users },
        { provide: PasswordService, useValue: { hash } },
      ],
    }).compile();
    auth = fixture.get(AuthService);
  });

  it('passes only the hash and account fields to persistence', async () => {
    const result = { id: 'user-id', username: input.username };
    users.create.mockResolvedValue(result);
    await expect(auth.register(input)).resolves.toEqual(result);
    expect(hash).toHaveBeenCalledWith(input.password);
    expect(users.create.mock.calls).toStrictEqual([
      [
        {
          username: input.username,
          email: input.email,
          displayName: input.displayName,
          passwordHash: 'synthetic-hash',
        },
      ],
    ]);
  });

  it('rejects reserved usernames before hashing or writing', async () => {
    users.isUsernameReserved.mockReturnValue(true);
    await expect(
      auth.register({ ...input, username: 'admin' }),
    ).rejects.toBeInstanceOf(UsernameReservedError);
    expect(users.isUsernameReserved).toHaveBeenCalledWith('admin');
    expect(hash).not.toHaveBeenCalled();
    expect(users.create).not.toHaveBeenCalled();
  });

  it('does not write when hashing fails', async () => {
    const error = new Error('Hash failed');
    hash.mockRejectedValue(error);
    await expect(auth.register(input)).rejects.toBe(error);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('propagates unexpected persistence failures', async () => {
    const error = new Error('Database unavailable');
    users.create.mockRejectedValue(error);
    await expect(auth.register(input)).rejects.toBe(error);
  });
});
