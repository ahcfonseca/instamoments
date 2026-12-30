import type { GraphQLFormattedError } from 'graphql';

// Never echo invalid variables, query literals or exception details.
export function formatGraphqlError(
  error: GraphQLFormattedError,
): GraphQLFormattedError {
  const { path, locations } = error;
  let code = error.extensions?.code;
  let message: string;
  switch (code) {
    case 'BAD_USER_INPUT':
      message = path ? error.message : 'Invalid input.';
      break;
    case 'INVALID_CREDENTIALS':
      message = 'Invalid email or password.';
      break;
    case 'REGISTRATION_UNAVAILABLE':
      message = 'Registration unavailable with these details.';
      break;
    case 'GRAPHQL_PARSE_FAILED':
      message = 'Invalid GraphQL document.';
      break;
    case 'GRAPHQL_VALIDATION_FAILED':
      message =
        error.message === 'Operation exceeds query limits.'
          ? error.message
          : 'Invalid GraphQL operation.';
      break;
    case 'BAD_REQUEST':
      message = 'Invalid request.';
      break;
    case 'PERSISTED_QUERY_NOT_FOUND':
    case 'PERSISTED_QUERY_NOT_SUPPORTED':
      message = error.message;
      break;
    case 'UNAUTHENTICATED':
      message = 'Please sign in to continue.';
      break;

    case 'PASSWORD_CHANGE_FAILED':
      message = 'Unable to change password.';
      break;
    default:
      code = 'INTERNAL_SERVER_ERROR';
      message = 'Internal server error.';
  }
  return {
    message,
    ...(path && { path }),
    ...(locations && { locations }),
    extensions: { code },
  };
}
