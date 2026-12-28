import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UsernameReservedError } from '../users/errors/username-reserved.error.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';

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
        AuthService,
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
