import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { formatGraphqlError } from '../common/graphql/format-error.js';
import { limitOperations, limits } from '../common/graphql/operation-limits.js';

export const graphqlConfig: ApolloDriverConfig = {
  driver: ApolloDriver,
  autoSchemaFile: true,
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
