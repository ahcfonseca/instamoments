import { createUserSchema, usernameSchema } from '@instamoments/validation';
import { GraphQLError } from 'graphql';
import { describe, expect, it } from 'vitest';
import { graphqlValidationPipe } from './graphql-validation.pipe.js';

describe('graphqlValidationPipe', () => {
  const username = graphqlValidationPipe(usernameSchema, 'Invalid username.');
  const registration = graphqlValidationPipe(
    createUserSchema,
    'Invalid registration data.',
  );
  const metadata = { type: 'custom' } as const;

  it('normalizes a username from a custom argument', async () => {
    await expect(username.transform('Maria', metadata)).resolves.toBe('maria');
  });

  it('normalizes registration fields and preserves the password', async () => {
    const password = '  Synthetic Passphrase  ';
    const input = {
      email: 'Maria@Example.com',
      username: 'Maria',
      displayName: ' Maria Silva ',
      password,
    };
    await expect(registration.transform(input, metadata)).resolves.toEqual({
      email: 'maria@example.com',
      username: 'maria',
      displayName: 'Maria Silva',
      password,
    });
  });

  it('rejects invalid usernames with a GraphQL error', async () => {
    const result = username.transform('ab', metadata);
    await expect(result).rejects.toBeInstanceOf(GraphQLError);
    await expect(result).rejects.toMatchObject({
      message: 'Invalid username.',
      extensions: { code: 'BAD_USER_INPUT' },
    });
  });

  it('returns only the configured public error for invalid registration data', async () => {
    const result = registration.transform({ password: 'short' }, metadata);
    await expect(result).rejects.toMatchObject({
      message: 'Invalid registration data.',
      extensions: { code: 'BAD_USER_INPUT' },
    });
  });
});
