import {
  StandardSchemaValidationPipe,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import { GraphQLError } from 'graphql';

export class GraphqlInputError extends GraphQLError {
  constructor(message: string) {
    super(message, { extensions: { code: 'BAD_USER_INPUT' } });
  }
}

export function graphqlValidationPipe(
  schema: NonNullable<ArgumentMetadata['schema']>,
  message: string,
): PipeTransform<unknown, unknown> {
  const pipe = new StandardSchemaValidationPipe({
    transform: true,
    validateCustomDecorators: true,
    exceptionFactory: () => new GraphqlInputError(message),
  });

  return {
    transform(value: unknown, metadata: ArgumentMetadata) {
      return pipe.transform(value, { ...metadata, schema });
    },
  };
}
