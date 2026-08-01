import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { STARTER_METRICS } from './registry';
import { seedMetrics } from './seed';

test('seedMetrics writes the registry into the database', () => {
  const repo = createRepository(createTestDb());
  seedMetrics(repo, STARTER_METRICS);
  expect(repo.getMetrics()).toHaveLength(STARTER_METRICS.length);
});

test('metrics read back from the database match the registry', () => {
  const repo = createRepository(createTestDb());
  seedMetrics(repo, STARTER_METRICS);
  const mood = repo.getMetrics().find((m) => m.id === 'mood');
  expect(mood?.enumOptions).toEqual(['1', '2', '3', '4', '5']);
  expect(mood?.aggregation).toBe('avg');
});

test('seedMetrics is idempotent across runs', () => {
  const repo = createRepository(createTestDb());
  seedMetrics(repo, STARTER_METRICS);
  seedMetrics(repo, STARTER_METRICS);
  expect(repo.getMetrics()).toHaveLength(STARTER_METRICS.length);
});

test('seedMetrics updates a metric whose definition changed', () => {
  const repo = createRepository(createTestDb());
  seedMetrics(repo, STARTER_METRICS);

  const renamed = STARTER_METRICS.map((m) =>
    m.id === 'steps' ? { ...m, name: 'Шаги за день' } : m,
  );
  seedMetrics(repo, renamed);

  expect(repo.getMetrics().find((m) => m.id === 'steps')?.name).toBe(
    'Шаги за день',
  );
});

test('seedMetrics rejects an invalid registry before touching the database', () => {
  const repo = createRepository(createTestDb());
  const bad: unknown = [{ id: 'x', name: 'X', valueType: 'timestamp' }];
  expect(() => {
    seedMetrics(repo, bad);
  }).toThrow();
  expect(repo.getMetrics()).toHaveLength(0);
});
