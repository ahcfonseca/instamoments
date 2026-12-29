import { describe, expect, it } from 'vitest';
import { loginSchema } from '../index.js';

describe('loginSchema', () => {
  const input = { email: 'Luna@Example.com', password: ' Short ' };

  it('normalizes email and preserves an existing password exactly', () => {
    expect(loginSchema.parse(input)).toEqual({
      email: 'luna@example.com',
      password: ' Short ',
    });
  });

  it.each([
    { ...input, email: 'invalid' },
    { ...input, password: '' },
    { email: input.email },
    { password: input.password },
    { ...input, userId: 'unexpected' },
  ])('rejects invalid input (case %i)', (value) => {
    expect(loginSchema.safeParse(value).success).toBe(false);
  });
});
