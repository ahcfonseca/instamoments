import { createHash, randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { PasswordService } from './password.service.js';
import { AccountMailer, type Purpose } from './account-mailer.js';

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AccountEmailService {
  private readonly logger = new Logger(AccountEmailService.name);
  private readonly cooldown = new Map<string, number>();
  constructor(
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
      const user = await this.prisma.db.orm.public.User.where({ email })
        .select('id', 'emailVerifiedAt')
        .first();
      if (!user || (purpose === 'verify-email' && user.emailVerifiedAt))
        return false;
      const token = randomBytes(32).toString('base64url');
      const expiresAt = new Date(
        now + (purpose === 'verify-email' ? 1440 : 30) * 60000,
      );
      await this.prisma.db.transaction(async (tx) => {
        const tokens = tx.orm.public.EmailToken;
        await tokens.where({ userId: user.id, purpose }).deleteAndCount();
        await tokens.create({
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
    const filter = {
      tokenHash: digest(token),
      purpose: password === undefined ? 'verify-email' : 'reset-password',
    };
    const record = await this.prisma.db.orm.public.EmailToken.where(filter)
      .where((t) => t.expiresAt.gt(new Date()))
      .select('userId')
      .first();
    if (!record) return false;
    const { userId } = record;
    const passwordHash =
      password === undefined ? null : await this.passwords.hash(password);
    return this.prisma.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const removed = await db.EmailToken.where(filter)
        .where((t) => t.expiresAt.gt(new Date()))
        .deleteAndCount();
      if (removed !== 1) return false;
      if (passwordHash === null) {
        await db.User.where({ id: userId }).updateAndCount({
          emailVerifiedAt: new Date(),
        });
      } else {
        const changed = await db.PasswordCredential.where({
          userId,
        }).updateAndCount({ passwordHash });
        if (changed !== 1) throw new Error('Missing password credential.');
        await db.Session.where({ userId, revokedAt: null }).updateAndCount({
          revokedAt: new Date(),
        });
      }
      return true;
    });
  }
}
