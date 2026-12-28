import { describe, expect, it } from 'vitest';
import { envSchema } from './env.schema.js';

describe('envSchema', () => {
  it('uses development defaults when variables are missing', () => {
    expect(envSchema.parse({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3001,
    });
  });

  it.each(['development', 'test', 'production'])(
    'accepts NODE_ENV=%s',
    (NODE_ENV) => {
      expect(envSchema.parse({ NODE_ENV }).NODE_ENV).toBe(NODE_ENV);
    },
  );

  it.each(['', 'prod', 'Production'])('rejects NODE_ENV="%s"', (NODE_ENV) => {
    expect(envSchema.safeParse({ NODE_ENV }).success).toBe(false);
  });

  it.each(['1', '8080', '65535'])('converts PORT=%s to a number', (PORT) => {
    expect(envSchema.parse({ PORT }).PORT).toBe(Number(PORT));
  });

  it.each(['', 'abc', '0', '-1', '65536', '3.5', '1e3', ' 3001 '])(
    'rejects PORT="%s" instead of falling back to the default',
    (PORT) => {
      expect(envSchema.safeParse({ PORT }).success).toBe(false);
    },
  );
});
