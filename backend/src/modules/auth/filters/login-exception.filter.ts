import { Catch } from '@nestjs/common';
import type { GqlExceptionFilter } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error.js';

@Catch(InvalidCredentialsError)
export class LoginExceptionFilter implements GqlExceptionFilter {
  catch(): GraphQLError {
    return new GraphQLError('Invalid email or password.', {
      extensions: { code: 'INVALID_CREDENTIALS' },
    });
  }
}
