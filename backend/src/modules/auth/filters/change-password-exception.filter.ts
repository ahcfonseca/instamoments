import { Catch } from '@nestjs/common';
import type { GqlExceptionFilter } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error.js';

@Catch(InvalidCredentialsError)
export class ChangePasswordExceptionFilter implements GqlExceptionFilter {
  catch(): GraphQLError {
    return new GraphQLError('Unable to change password.', {
      extensions: {
        code: 'PASSWORD_CHANGE_FAILED',
      },
    });
  }
}
