import { describe, expect, it } from 'vitest';
import { createUserSchema } from './create-user.schema.js';

const input = {
  email: 'alex@example.com',
  username: 'alex.morgan_7',
  displayName: ' Alex Morgan ',
  password: ' a sample passphrase ',
};

describe('createUserSchema', () => {
  it('trims the display name and preserves password spaces without confirmation', () => {
    const dto = createUserSchema.parse(input);
    expect(dto.displayName).toBe('Alex Morgan');
    expect(dto.password).toBe(input.password);
  });

  it('normalizes account identifiers while preserving the exact password', () => {
    const password = '  A Mixed Case Passphrase  ';
    const dto = createUserSchema.parse({
      ...input,
      email: 'Alex@Example.COM',
      username: 'Alex.Morgan_7',
      password,
    });

    expect(dto.email).toBe(input.email);
    expect(dto.username).toBe(input.username);
    expect(dto.password).toBe(password);
  });

  it.each([
    ['email', 'invalid'],
    ['username', 'ab'],
    ['username', 'a'.repeat(31)],
    ['username', '.alex'],
    ['username', 'alex.'],
    ['username', 'alex..morgan'],
    ['username', 'alex!'],
    ['username', 123],
    ['displayName', '   '],
    ['displayName', 'a'.repeat(81)],
    ['password', 'x'.repeat(14)],
    ['password', 'x'.repeat(129)],
  ] as const)('rejects invalid %s (case %#)', (field, value) => {
    const result = createUserSchema.safeParse({ ...input, [field]: value });
    expect(result.error?.issues.map((issue) => issue.path[0])).toContain(field);
  });

  it.each([
    ['abc', 1, 15],
    ['a'.repeat(30), 80, 128],
    ['Admin', 10, 16],
  ] as const)(
    'accepts valid format for %s before business checks',
    (username, size, length) => {
      const result = createUserSchema.safeParse({
        ...input,
        username,
        displayName: 'a'.repeat(size),
        password: 'x'.repeat(length),
      });
      expect(result.success).toBe(true);
    },
  );

  it('requires all four registration fields', () => {
    const result = createUserSchema.safeParse({});
    expect(result.error?.issues.map((issue) => issue.path[0]).sort()).toEqual(
      Object.keys(input).sort(),
    );
  });

  it('counts supplementary characters once', () => {
    const character = '\u{1F33F}';
    expect(
      createUserSchema.safeParse({ ...input, password: character.repeat(14) })
        .success,
    ).toBe(false);
    expect(
      createUserSchema.safeParse({
        ...input,
        displayName: character.repeat(80),
      }).success,
    ).toBe(true);
  });

  it.each(['id', 'emailVerifiedAt', 'createdAt', 'confirmPassword', 'isAdmin'])(
    'rejects an extra %s field',
    (field) => {
      const result = createUserSchema.safeParse({
        ...input,
        [field]: 'unexpected',
      });
      expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
    },
  );
});
