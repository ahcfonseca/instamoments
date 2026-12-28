import { describe, expect, it } from 'vitest';
import { envSchema } from './env.schema.js';

const DATABASE_URL = 'postgresql://test@localhost/test';

describe('envSchema', () => {
  it.each([undefined, '', 'invalid', 'https://localhost/db'])(
    'rejects an invalid database URL (%s)',
    (value) => {
      expect(envSchema.safeParse({ DATABASE_URL: value }).success).toBe(false);
    },
  );

  it('uses development defaults for optional settings', () => {
    expect(envSchema.parse({ DATABASE_URL })).toEqual({
      DATABASE_URL,
      NODE_ENV: 'development',
      PORT: 3001,
    });
  });

  it.each(['development', 'test', 'production'])(
    'accepts NODE_ENV=%s',
    (NODE_ENV) => {
      expect(envSchema.parse({ DATABASE_URL, NODE_ENV }).NODE_ENV).toBe(
        NODE_ENV,
      );
    },
  );

  it.each(['', 'prod', 'Production'])('rejects NODE_ENV="%s"', (NODE_ENV) => {
    expect(envSchema.safeParse({ DATABASE_URL, NODE_ENV }).success).toBe(false);
  });

  it.each(['1', '8080', '65535'])('converts PORT=%s to a number', (PORT) => {
    expect(envSchema.parse({ DATABASE_URL, PORT }).PORT).toBe(Number(PORT));
  });

  it.each(['', 'abc', '0', '-1', '65536', '3.5', '1e3', ' 3001 '])(
    'rejects PORT="%s" instead of falling back to the default',
    (PORT) => {
      expect(envSchema.safeParse({ DATABASE_URL, PORT }).success).toBe(false);
    },
  );
});
