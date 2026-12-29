import { join } from 'node:path';
import type { ConfigService } from '@nestjs/config';
import type { Environment } from './env.schema.js';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { formatGraphqlError } from '../common/graphql/format-error.js';
import { limitOperations, limits } from '../common/graphql/operation-limits.js';

export function createGraphqlConfig(
  config: ConfigService<Environment>,
): ApolloDriverConfig {
  return {
    driver: ApolloDriver,
    autoSchemaFile:
      config.getOrThrow('NODE_ENV', { infer: true }) === 'development'
        ? join(import.meta.dirname, '../..', 'schema.graphql')
        : true,
    sortSchema: true,
    path: '/graphql',
    includeStacktraceInErrorResponses: false,
    fieldResolverEnhancers: ['filters'],
    allowBatchedHttpRequests: false,
    parseOptions: { maxTokens: limits.tokens },
    validationRules: [limitOperations],
    hideSchemaDetailsFromClientErrors: true,
    formatError: formatGraphqlError,
  };
}
