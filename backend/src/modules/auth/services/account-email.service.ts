import { SessionRepository } from '../repositories/session.repository.js';
import { PasswordCredentialRepository } from '../repositories/password-credential.repository.js';
import { EmailTokenRepository } from '../repositories/email-token.repository.js';
import { UsersService } from '../../users/services/users.service.js';
import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service.js';
import { PasswordService } from './password.service.js';
import { AccountMailer, type Purpose } from '../account-mailer.js';

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AccountEmailService {
  private readonly logger = new Logger(AccountEmailService.name);
  private readonly cooldown = new Map<string, number>();
  constructor(
    private readonly users: UsersService,
    private readonly tokens: EmailTokenRepository,
    private readonly credentials: PasswordCredentialRepository,
    private readonly sessions: SessionRepository,
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly mailer: AccountMailer,
  ) {}

  requestReset(email: string) {
    // Acknowledge before account lookup to keep delivery and account existence private.
    setImmediate(() => {
      void this.issue(email, 'reset-password');
    });
    return true;
  }

  async issue(email: string, purpose: Purpose) {
    const now = Date.now();
    for (const [key, until] of this.cooldown)
      if (until <= now) this.cooldown.delete(key);
    const key = digest(purpose + ':' + email);
    if (this.cooldown.has(key) || this.cooldown.size >= 1000) return false;
    this.cooldown.set(key, now + 60000);
    try {
      const user = await this.users.findEmailRecipient(email);
      if (!user || (purpose === 'verify-email' && user.emailVerifiedAt))
        return false;
      const token = randomBytes(32).toString('base64url');
      const expiresAt = new Date(
        now + (purpose === 'verify-email' ? 1440 : 30) * 60000,
      );
      await this.prisma.db.transaction(async (tx) => {
        await this.tokens.replace(tx, {
          userId: user.id,
          purpose,
          tokenHash: digest(token),
          expiresAt,
        });
      });
      await this.mailer.send(email, purpose, token);
      return true;
    } catch {
      this.cooldown.delete(key);
      this.logger.warn('Account email delivery failed.');
      return false;
    }
  }

  async redeem(token: string, password?: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
    const filter: { tokenHash: string; purpose: Purpose } = {
      tokenHash: digest(token),
      purpose: password === undefined ? 'verify-email' : 'reset-password',
    };
    const record = await this.tokens.findActive(filter);
    if (!record) return false;
    const { userId } = record;
    const passwordHash =
      password === undefined ? null : await this.passwords.hash(password);
    return this.prisma.db.transaction(async (tx) => {
      if (!(await this.tokens.consume(tx, filter))) return false;
      if (passwordHash === null) {
        await this.users.markEmailVerified(tx, userId);
      } else {
        await this.credentials.updateHash(tx, userId, passwordHash);
        await this.sessions.revokeAll(tx, userId);
      }
      return true;
    });
  }

  async notifyPasswordChanged(email: string): Promise<void> {
    try {
      await this.mailer.sendPasswordChanged(email);
    } catch {
      this.logger.warn('Password change notification delivery failed.');
    }
  }
}
