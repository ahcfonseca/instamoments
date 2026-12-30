import { Injectable } from '@nestjs/common';
import {
  PrismaService,
  type Transaction,
} from '../../../database/prisma.service.js';

import type { Purpose } from '../account-mailer.js';
type TokenKey = { tokenHash: string; purpose: Purpose };
@Injectable()
export class EmailTokenRepository {
  constructor(private readonly prisma: PrismaService) {}
  async replace(
    tx: Transaction,
    input: TokenKey & { userId: string; expiresAt: Date },
  ) {
    const { userId, purpose } = input;
    const tokens = tx.orm.public.EmailToken;
    await tokens.where({ userId, purpose }).deleteAndCount();
    await tokens.create(input);
  }
  findActive(key: TokenKey) {
    return this.prisma.db.orm.public.EmailToken.where(key)
      .where((t) => t.expiresAt.gt(new Date()))
      .select('userId')
      .first();
  }
  async consume(tx: Transaction, key: TokenKey) {
    const removed = await tx.orm.public.EmailToken.where(key)
      .where((t) => t.expiresAt.gt(new Date()))
      .deleteAndCount();
    return removed === 1;
  }

  async invalidatePasswordResetTokens(tx: Transaction, userId: string) {
    await tx.orm.public.EmailToken.where({
      userId,
      purpose: 'reset-password',
    }).deleteAndCount();
  }
}
