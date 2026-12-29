import { Catch } from '@nestjs/common';
import type { GqlExceptionFilter } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { EmailAlreadyExistsError } from '../../users/errors/email-already-exists.error.js';
import { UsernameAlreadyExistsError } from '../../users/errors/username-already-exists.error.js';
import { UsernameReservedError } from '../../users/errors/username-reserved.error.js';

@Catch(
  EmailAlreadyExistsError,
  UsernameAlreadyExistsError,
  UsernameReservedError,
)
export class RegistrationExceptionFilter implements GqlExceptionFilter {
  catch(): GraphQLError {
    return new GraphQLError('Registration unavailable with these details.', {
      extensions: { code: 'REGISTRATION_UNAVAILABLE' },
    });
  }
}
