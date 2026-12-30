import { Injectable } from '@nestjs/common';
import {
  PrismaService,
  type Transaction,
} from '../../../database/prisma.service.js';

@Injectable()
export class SessionRepository {
  constructor(private readonly prisma: PrismaService) {}
  findActiveByTokenHash(tokenHash: string) {
    return this.prisma.db.orm.public.Session.where({
      tokenHash,
      revokedAt: null,
    })
      .where((s) => s.expiresAt.gt(new Date()))
      .select('id', 'userId')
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
  }

  async create(userId: string, tokenHash: string, expiresAt: Date) {
    await this.prisma.db.orm.public.Session.create({
      userId,
      tokenHash,
      expiresAt,
    });
  }
  async revokeByTokenHash(tokenHash: string) {
    await this.prisma.db.orm.public.Session.where({
      tokenHash,
      revokedAt: null,
    }).updateAndCount({ revokedAt: new Date() });
  }
  async revokeAll(tx: Transaction, userId: string) {
    await tx.orm.public.Session.where({
      userId,
      revokedAt: null,
    }).updateAndCount({ revokedAt: new Date() });
  }
}
