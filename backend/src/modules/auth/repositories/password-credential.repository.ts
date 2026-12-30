import { Injectable } from '@nestjs/common';
import { type Transaction } from '../../../database/prisma.service.js';

@Injectable()
export class PasswordCredentialRepository {
  async updateHash(tx: Transaction, userId: string, passwordHash: string) {
    const count = await tx.orm.public.PasswordCredential.where({
      userId,
    }).updateAndCount({ passwordHash });
    if (count !== 1) throw new Error('Missing password credential.');
  }
}
