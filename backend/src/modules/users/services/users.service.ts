import { Injectable } from '@nestjs/common';
import { RESERVED_USERNAMES } from '../constants/reserved-usernames.js';
import { UsersRepository } from '../repositories/users.repository.js';
import type { CreateUserInput } from '../types/create-user.input.js';
import type { Transaction } from '../../../database/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}
  isUsernameReserved(username: string) {
    return RESERVED_USERNAMES.has(username.toLowerCase());
  }
  findPublicProfileByUsername(username: string) {
    return this.users.findPublicProfileByUsername(username.toLowerCase());
  }
  findLoginByEmail(email: string) {
    return this.users.findLoginByEmail(email.toLowerCase());
  }
  findEmailRecipient(email: string) {
    return this.users.findEmailRecipient(email.toLowerCase());
  }
  markEmailVerified(tx: Transaction, id: string) {
    return this.users.markEmailVerified(tx, id);
  }
  create(input: CreateUserInput) {
    return this.users.createWithCredential(input);
  }
}
