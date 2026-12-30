import { createHash, randomBytes } from 'node:crypto';
import type { DeviceInfo } from '../types/device-info.js';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service.js';
import { SessionRepository } from '../repositories/session.repository.js';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class SessionService {
  constructor(
    private readonly sessions: SessionRepository,
    private readonly prisma: PrismaService,
  ) {}

  async findActiveSession(token: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

    const tokenHash = createHash('sha256').update(token).digest('hex');

    return this.sessions.findActiveByTokenHash(tokenHash);
  }

  async findCurrentUser(token: string) {
    const session = await this.findActiveSession(token);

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
    await this.sessions.revokeByTokenHash(tokenHash);
  }

  private async requireSession(token: string) {
    const session = await this.findActiveSession(token);
    if (!session) throw new UnauthorizedException();
    return session;
  }

  async listActive(token: string, first: number, after: string | null) {
    const current = await this.requireSession(token);

    // Reserve one slot for the current session on the first page only.
    const remaining = after === null ? first - 1 : first;
    const rows = await this.sessions.listOthers(
      current.userId,
      current.id,
      remaining + 1,
      after === current.id ? null : after,
    );
    const nodes = rows
      .slice(0, remaining)
      .map((row) => ({ ...row, isCurrent: false }));
    if (after === null) {
      const { id, browser, deviceType, operatingSystem, createdAt } = current;
      nodes.unshift({
        id,
        browser,
        deviceType,
        operatingSystem,
        createdAt,
        isCurrent: true,
      });
    }
    return {
      nodes,
      hasNextPage: rows.length > remaining,
      endCursor: nodes.at(-1)?.id ?? null,
    };
  }

  async revokeOtherSessions(token: string, targetId?: string) {
    const { id, userId } = await this.requireSession(token);
    if (targetId === id) return false;
    return this.prisma.db.transaction(async (tx) => {
      if (!(await this.sessions.lockActiveSession(tx, userId, id)))
        throw new UnauthorizedException();
      if (targetId !== undefined)
        return this.sessions.revokeOne(tx, userId, targetId);
      await this.sessions.revokeOthers(tx, userId, id);
      return true;
    });
  }

  async create(userId: string, device?: DeviceInfo) {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await this.sessions.create(userId, tokenHash, expiresAt, device);
    return { token, expiresAt };
  }
}
