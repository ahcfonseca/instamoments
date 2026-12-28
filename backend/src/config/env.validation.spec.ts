import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './env.validation.js';

const DATABASE_URL = 'postgresql://test@localhost/test';

describe('validateEnvironment', () => {
  it('returns typed settings without unrelated environment variables', () => {
    expect(
      validateEnvironment({ DATABASE_URL, PORT: '8080', OTHER: 'ignored' }),
    ).toEqual({ DATABASE_URL, NODE_ENV: 'development', PORT: 8080 });
  });

  it('reports both invalid fields without echoing the supplied values', () => {
    const validate = () =>
      validateEnvironment({
        DATABASE_URL,
        NODE_ENV: 'invalid-mode',
        PORT: 'invalid-port',
      });

    expect(validate).toThrow(/^Invalid environment configuration:/);
    expect(validate).toThrow(/NODE_ENV:/);
    expect(validate).toThrow(/PORT:/);
    expect(validate).not.toThrow(/invalid-mode|invalid-port/);
  });
});
