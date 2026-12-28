import { describe, expect, it } from 'vitest';
import { isUniqueConstraintError } from './is-unique-constraint-error.js';

describe('isUniqueConstraintError', () => {
  const conflict = {
    kind: 'sql_query',
    sqlState: '23505',
    constraint: 'users_email_key',
  };

  it('recognizes a unique constraint violation', () => {
    expect(isUniqueConstraintError(conflict)).toBe(true);
  });

  it.each([
    null,
    undefined,
    'failure',
    new Error('Database unavailable'),
    { ...conflict, kind: 'other' },
    { ...conflict, sqlState: '23503' },
    { ...conflict, constraint: 1 },
    { kind: 'sql_query', sqlState: '23505' },
  ])('rejects unrelated or incomplete errors (%j)', (error) => {
    expect(isUniqueConstraintError(error)).toBe(false);
  });
});
