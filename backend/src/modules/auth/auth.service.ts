import { Injectable } from '@nestjs/common';
import type { CreateUserDto } from '@instamoments/validation';
import { UsernameReservedError } from '../users/errors/username-reserved.error.js';
import { UsersService } from '../users/users.service.js';
import { PasswordService } from './password.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
  ) {}

  async register(
    input: CreateUserDto,
  ): Promise<{ id: string; username: string }> {
    if (this.usersService.isUsernameReserved(input.username)) {
      throw new UsernameReservedError();
    }

    const passwordHash = await this.passwordService.hash(input.password);

    return this.usersService.create({
      email: input.email,
      username: input.username,
      displayName: input.displayName,
      passwordHash,
    });
  }
}
