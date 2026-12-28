import { describe, expect, it } from 'vitest';
import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const service = new PasswordService();
  const password = 'synthetic test passphrase';

  it('accepts the original password and rejects a different one', async () => {
    const hash = await service.hash(password);
    expect(hash).toMatch(/^\$argon2id\$/);
    await expect(service.verify(password, hash)).resolves.toBe(true);
    await expect(service.verify('incorrect passphrase', hash)).resolves.toBe(
      false,
    );
  });

  it('produces distinct hashes for the same password', async () => {
    const first = await service.hash(password);
    expect(await service.hash(password)).not.toBe(first);
  });
});
