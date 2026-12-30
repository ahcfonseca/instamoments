import { createHash } from 'node:crypto';
import { PrismaService } from '../../../database/prisma.service.js';
import { Test } from '@nestjs/testing';
import { expect, it, vi } from 'vitest';
import { SessionRepository } from '../repositories/session.repository.js';
import { SessionService } from './session.service.js';

it('rejects malformed tokens before querying and only sends the digest to persistence', async () => {
  const findActiveByTokenHash = vi.fn().mockResolvedValue(null);
  const fixture = await Test.createTestingModule({
    providers: [
      { provide: PrismaService, useValue: {} },
      SessionService,
      { provide: SessionRepository, useValue: { findActiveByTokenHash } },
    ],
  }).compile();
  const sessions = fixture.get(SessionService);
  expect(await sessions.findActiveSession('invalid')).toBeNull();
  expect(findActiveByTokenHash).not.toHaveBeenCalled();
  const token = 'a'.repeat(43);
  await sessions.findActiveSession(token);
  expect(findActiveByTokenHash).toHaveBeenCalledWith(
    createHash('sha256').update(token).digest('hex'),
  );
  await fixture.close();
});
