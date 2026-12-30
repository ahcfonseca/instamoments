import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async findCurrentUser(token: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await this.prisma.db.orm.public.Session.where({
      tokenHash,
      revokedAt: null,
    })
      .where((s) => s.expiresAt.gt(new Date()))
      .select('userId')
      .include('user', (user) =>
        user.select(
          'id',
          'username',
          'displayName',
          'email',
          'emailVerifiedAt',
        ),
      )
      .first();

    return session?.user
      ? {
          ...session.user,
          emailVerified: session.user.emailVerifiedAt !== null,
        }
      : null;
  }

  async revoke(token: string): Promise<void> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return;
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.prisma.db.orm.public.Session.where({
      tokenHash,
      revokedAt: null,
    }).updateAndCount({ revokedAt: new Date() });
  }

  async create(userId: string) {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await this.prisma.db.orm.public.Session.create({
      userId,
      tokenHash,
      expiresAt,
    });
    return { token, expiresAt };
  }
}
