import { buildSchema, parse, validate } from 'graphql';
import { describe, expect, it } from 'vitest';
import { limitOperations } from './operation-limits.js';

describe('GraphQL depth', () => {
  const schema = buildSchema('type Query { child: Query, value: Int }');
  function errors(depth: number) {
    const query =
      '{' +
      'child {'.repeat(depth - 1) +
      ' ...Leaf' +
      '}'.repeat(depth) +
      ' fragment Leaf on Query { ... on Query { value } }';
    return validate(schema, parse(query), [limitOperations]);
  }

  it('counts fields through fragments without charging extra depth for spreads', () => {
    expect(errors(8)).toHaveLength(0);
    expect(errors(9)).toHaveLength(1);
  });
});
