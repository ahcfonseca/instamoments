import type { DeviceInfo } from '../types/device-info.js';
import { randomBytes } from 'node:crypto';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import type {
  ChangePasswordDto,
  CreateUserDto,
  LoginDto,
} from '@instamoments/validation';
import { PrismaService } from '../../../database/prisma.service.js';
import { UsernameReservedError } from '../../users/errors/username-reserved.error.js';
import { UsersService } from '../../users/services/users.service.js';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error.js';
import { EmailTokenRepository } from '../repositories/email-token.repository.js';
import { PasswordCredentialRepository } from '../repositories/password-credential.repository.js';
import { SessionRepository } from '../repositories/session.repository.js';
import { AccountEmailService } from './account-email.service.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './session.service.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyPasswordHash!: string;

  constructor(
    private readonly emails: AccountEmailService,
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly sessions: SessionService,
    private readonly prisma: PrismaService,
    private readonly credentials: PasswordCredentialRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly emailTokens: EmailTokenRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    const randomPassword = randomBytes(32).toString('hex');
    this.dummyPasswordHash = await this.passwordService.hash(randomPassword);
  }

  async login(input: LoginDto, device?: DeviceInfo) {
    const user = await this.validateCredentials(input);
    const session = await this.sessions.create(user.id, device);

    return { user, session };
  }

  async validateCredentials(
    input: LoginDto,
  ): Promise<{ id: string; username: string }> {
    const user = await this.verifyCredentials(input);

    return {
      id: user.id,
      username: user.username,
    };
  }

  private async verifyCredentials(input: LoginDto) {
    const user = await this.usersService.findLoginByEmail(input.email);

    const passwordHash = user?.passwordHash ?? this.dummyPasswordHash;

    const isValid = await this.passwordService.verify(
      input.password,
      passwordHash,
    );

    if (!user || !isValid) {
      throw new InvalidCredentialsError();
    }

    return user;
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

  private async reauthenticate(token: string, currentPassword: string) {
    const session = await this.sessions.findActiveSession(token);

    if (!session?.user) {
      throw new InvalidCredentialsError();
    }

    const user = await this.verifyCredentials({
      email: session.user.email,
      password: currentPassword,
    });

    if (user.id !== session.userId) {
      throw new InvalidCredentialsError();
    }

    return {
      userId: session.userId,
      sessionId: session.id,
      email: session.user.email,
      currentHash: user.passwordHash,
    };
  }

  async changePassword(
    token: string,
    input: ChangePasswordDto,
  ): Promise<boolean> {
    const account = await this.reauthenticate(token, input.currentPassword);

    const newHash = await this.passwordService.hash(input.newPassword);

    await this.prisma.db.transaction(async (tx) => {
      await this.emailTokens.invalidatePasswordResetTokens(tx, account.userId);

      const updated = await this.credentials.updateHashIfUnchanged(
        tx,
        account.userId,
        account.currentHash,
        newHash,
      );

      if (!updated) {
        throw new InvalidCredentialsError();
      }

      const activeSession = await this.sessionRepository.lockActiveSession(
        tx,
        account.userId,
        account.sessionId,
      );

      if (!activeSession) {
        throw new InvalidCredentialsError();
      }

      await this.sessionRepository.revokeOthers(
        tx,
        account.userId,
        account.sessionId,
      );
    });

    await this.emails.notifyPasswordChanged(account.email);

    return true;
  }
}
