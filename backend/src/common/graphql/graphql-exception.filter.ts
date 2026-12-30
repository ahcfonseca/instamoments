import {
  Catch,
  Logger,
  UnauthorizedException,
  type ArgumentsHost,
} from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import { GqlArgumentsHost, type GqlContextType } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';

import { GraphqlInputError } from '../pipes/graphql-validation.pipe.js';

type RequestContext = {
  req?: { res?: { locals?: { requestId?: string } } };
};

@Catch()
export class GraphqlExceptionFilter extends BaseExceptionFilter<unknown> {
  private readonly logger = new Logger(GraphqlExceptionFilter.name);

  constructor(adapter: HttpAdapterHost) {
    super(adapter.httpAdapter);
  }

  override catch(error: unknown, host: ArgumentsHost) {
    if (host.getType<GqlContextType>() !== 'graphql') {
      return super.catch(error, host);
    }

    if (error instanceof GraphqlInputError) return error;

    if (error instanceof UnauthorizedException) {
      return new GraphQLError('Please sign in to continue.', {
        extensions: { code: 'UNAUTHENTICATED' },
      });
    }

    const gql = GqlArgumentsHost.create(host);
    const field = gql.getInfo<{ fieldName: string }>().fieldName;
    const context = gql.getContext<RequestContext>();
    this.logger.error({
      event: 'graphql.execution.failed',
      field,
      requestId: context?.req?.res?.locals?.requestId,
    });

    return new GraphQLError('Internal server error.', {
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    });
  }
}
