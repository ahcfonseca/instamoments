import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { SessionRepository } from '../repositories/session.repository.js';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class SessionService {
  constructor(private readonly sessions: SessionRepository) {}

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

  async create(userId: string) {
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await this.sessions.create(userId, tokenHash, expiresAt);
    return { token, expiresAt };
  }
}
