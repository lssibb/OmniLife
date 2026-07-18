import { expect, test } from 'vitest';
import { STARTER_METRICS, validateRegistry } from './registry';

test('validateRegistry accepts the starter metrics', () => {
  expect(() => validateRegistry(STARTER_METRICS)).not.toThrow();
});

test('validateRegistry returns all starter metrics', () => {
  expect(validateRegistry(STARTER_METRICS)).toHaveLength(
    STARTER_METRICS.length,
  );
});

test('validateRegistry rejects a metric with an unknown valueType', () => {
  const bad: unknown = [
    {
      id: 'x',
      name: 'X',
      valueType: 'timestamp',
      unit: null,
      enumOptions: null,
      source: 'manual',
      aggregation: 'last',
    },
  ];
  expect(() => validateRegistry(bad)).toThrow();
});
