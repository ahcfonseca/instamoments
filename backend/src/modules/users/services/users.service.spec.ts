import { Test } from '@nestjs/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import { UsersRepository } from '../repositories/users.repository.js';
import { UsersService } from './users.service.js';
describe('UsersService.isUsernameReserved', () => {
  let usersService: UsersService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: UsersRepository, useValue: {} }],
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
