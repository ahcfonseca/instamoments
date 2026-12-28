type UniqueConstraintError = {
  kind: 'sql_query';
  sqlState: '23505';
  constraint: string;
};

export function isUniqueConstraintError(
  error: unknown,
): error is UniqueConstraintError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'kind' in error &&
    error.kind === 'sql_query' &&
    'sqlState' in error &&
    error.sqlState === '23505' &&
    'constraint' in error &&
    typeof error.constraint === 'string'
  );
}
