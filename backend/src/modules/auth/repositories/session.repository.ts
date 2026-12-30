import type { DeviceInfo } from '../types/device-info.js';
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
      .select(
        'id',
        'userId',
        'browser',
        'deviceType',
        'operatingSystem',
        'createdAt',
      )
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

  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    device?: DeviceInfo,
  ) {
    await this.prisma.db.orm.public.Session.create({
      userId,
      tokenHash,
      expiresAt,
      deviceType: device?.deviceType ?? null,
      browser: device?.browser ?? null,
      operatingSystem: device?.operatingSystem ?? null,
    });
  }

  // Session IDs are UUIDv7. The cursor still works if its row is revoked.
  listOthers(
    userId: string,
    currentId: string,
    limit: number,
    after: string | null,
  ) {
    const query = this.prisma.db.orm.public.Session.where({
      userId,
      revokedAt: null,
    })
      .where((s) => s.id.neq(currentId))
      .where((s) => s.expiresAt.gt(new Date()));
    const page = after ? query.where((s) => s.id.lt(after)) : query;
    return page
      .orderBy((s) => s.id.desc())
      .limit(limit)
      .select('id', 'browser', 'deviceType', 'operatingSystem', 'createdAt')
      .all();
  }

  async revokeOne(tx: Transaction, userId: string, id: string) {
    const changed = await tx.orm.public.Session.where({
      userId,
      id,
      revokedAt: null,
    })
      .where((s) => s.expiresAt.gt(new Date()))
      .updateAndCount({ revokedAt: new Date() });
    return changed === 1;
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

  async revokeOthers(
    tx: Transaction,
    userId: string,
    currentSessionId: string,
  ) {
    await tx.orm.public.Session.where({
      userId,
      revokedAt: null,
    })
      .where((session) => session.id.neq(currentSessionId))
      .updateAndCount({
        revokedAt: new Date(),
      });
  }

  async lockActiveSession(
    tx: Transaction,
    userId: string,
    sessionId: string,
  ): Promise<boolean> {
    const session = await tx.orm.public.Session.where({
      id: sessionId,
      userId,
      revokedAt: null,
    })
      .where((session) => session.expiresAt.gt(new Date()))
      .select('id')
      .forUpdate()
      .first();

    return Boolean(session);
  }
}
