import { AccountEmailService } from './account-email.service.js';
import { randomBytes } from 'node:crypto';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { CreateUserDto, LoginDto } from '@instamoments/validation';
import { UsernameReservedError } from '../../users/errors/username-reserved.error.js';
import { UsersService } from '../../users/services/users.service.js';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error.js';
import { SessionService } from './session.service.js';
import { PasswordService } from './password.service.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyPasswordHash!: string;

  constructor(
    private readonly emails: AccountEmailService,
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly sessions: SessionService,
  ) {}

  async onModuleInit(): Promise<void> {
    const randomPassword = randomBytes(32).toString('hex');
    this.dummyPasswordHash = await this.passwordService.hash(randomPassword);
  }

  async login(input: LoginDto) {
    const user = await this.validateCredentials(input);
    const session = await this.sessions.create(user.id);
    return { user, session };
  }

  async validateCredentials(
    input: LoginDto,
  ): Promise<{ id: string; username: string }> {
    const user = await this.usersService.findLoginByEmail(input.email);
    const passwordHash = user?.passwordHash ?? this.dummyPasswordHash;
    const isValid = await this.passwordService.verify(
      input.password,
      passwordHash,
    );

    if (!user || !isValid) {
      throw new InvalidCredentialsError();
    }

    return { id: user.id, username: user.username };
  }

  async register(
    input: CreateUserDto,
  ): Promise<{ id: string; username: string }> {
    if (this.usersService.isUsernameReserved(input.username)) {
      throw new UsernameReservedError();
    }

    const passwordHash = await this.passwordService.hash(input.password);

    const user = await this.usersService.create({
      email: input.email,
      username: input.username,
      displayName: input.displayName,
      passwordHash,
    });
    await this.emails.issue(input.email, 'verify-email');
    return user;
  }
}
