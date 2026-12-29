import {
  GraphQLError,
  Kind,
  type SelectionSetNode,
  type ValidationRule,
} from 'graphql';

export const limits = {
  tokens: 2000,
  selections: 250,
  depth: 8,
  queryFields: 5,
  mutationFields: 1,
};

// Count each spread at its point of use. Bound traversal even for cyclic fragments.
export const limitOperations: ValidationRule = (context) => ({
  OperationDefinition(operation) {
    const maxFields =
      operation.operation === 'mutation'
        ? limits.mutationFields
        : limits.queryFields;
    let rootFields = 0;
    let selections = 0;

    function exceedsLimit(
      set: SelectionSetNode,
      depth: number,
      maxDepth: number,
    ): boolean {
      return set.selections.some((node) => {
        if (++selections > limits.selections) return true;
        if (node.kind === Kind.INLINE_FRAGMENT) {
          return exceedsLimit(node.selectionSet, depth, maxDepth);
        }
        if (node.kind === Kind.FRAGMENT_SPREAD) {
          const fragment = context.getFragment(node.name.value);
          return (
            !!fragment && exceedsLimit(fragment.selectionSet, depth, maxDepth)
          );
        }
        if (depth === 1 && ++rootFields > maxFields) return true;
        // Schema tooling follows nested ofType references deeper than product queries.
        const allowed =
          depth === 1 && ['__schema', '__type'].includes(node.name.value)
            ? 16
            : maxDepth;
        if (depth > allowed) return true;
        return (
          !!node.selectionSet &&
          exceedsLimit(node.selectionSet, depth + 1, allowed)
        );
      });
    }

    if (exceedsLimit(operation.selectionSet, 1, limits.depth)) {
      context.reportError(
        new GraphQLError('Operation exceeds query limits.', {
          nodes: operation,
        }),
      );
    }
  },
});
