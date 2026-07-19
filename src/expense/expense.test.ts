import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { parseMeta } from '../validation/schemas';
import { EXPENSE_CATEGORIES, buildExpenseObservation } from './expense';

test('there are eight quick-add categories (spec §5)', () => {
  expect(EXPENSE_CATEGORIES).toHaveLength(8);
});

test('buildExpenseObservation converts rubles to kopecks and tags the category', () => {
  expect(buildExpenseObservation(840, 'еда', 1000)).toEqual({
    metricId: 'expense',
    timestamp: 1000,
    value: 84000,
    textValue: null,
    meta: '{"category":"еда"}',
  });
});

test('buildExpenseObservation rounds sub-ruble amounts to whole kopecks', () => {
  expect(buildExpenseObservation(12.5, 'транспорт', 1000).value).toBe(1250);
});

test('buildExpenseObservation rejects a non-positive amount', () => {
  expect(() => buildExpenseObservation(0, 'еда', 1000)).toThrow();
});

test('buildExpenseObservation rejects an unknown category', () => {
  expect(() => buildExpenseObservation(100, 'ракета', 1000)).toThrow();
});

test('an expense persists through the repository with a readable category', () => {
  const repo = createRepository(createTestDb());
  repo.append([buildExpenseObservation(840, 'еда', 1000)]);

  const row = repo.getObservations({ from: 0, to: 2000 })[0];
  if (!row) throw new Error('expected an expense');
  expect(row.value).toBe(84000);
  if (row.meta === null) throw new Error('expected meta');
  expect(parseMeta('expense', row.meta)).toEqual({ category: 'еда' });
});
