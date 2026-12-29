import { describe, expect, it } from 'vitest';
import { RegistrationExceptionFilter } from './registration-exception.filter.js';

describe('RegistrationExceptionFilter', () => {
  it('exposes only the public registration failure', () => {
    const filter = new RegistrationExceptionFilter();
    expect(filter.catch().toJSON()).toEqual({
      message: 'Registration unavailable with these details.',
      extensions: { code: 'REGISTRATION_UNAVAILABLE' },
    });
  });
});
