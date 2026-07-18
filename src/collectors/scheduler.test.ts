import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { computeFetchRange, syncCollector } from './scheduler';

test('computeFetchRange backfills from now minus lookback when no checkpoint', () => {
  expect(computeFetchRange(null, 10_000, 3_000)).toEqual({
    from: 7_000,
    to: 10_000,
  });
});

test('computeFetchRange reads from the checkpoint when present', () => {
  expect(computeFetchRange(5_000, 10_000, 3_000)).toEqual({
    from: 5_000,
    to: 10_000,
  });
});

test('syncCollector writes source observations and advances checkpoint to now', () => {
  const repo = createRepository(createTestDb());

  syncCollector(
    repo,
    'steps',
    (range) => [
      {
        metricId: 'steps',
        timestamp: range.from + 1,
        value: 100,
        textValue: null,
        meta: null,
      },
    ],
    10_000,
    3_000,
  );

  expect(repo.getCheckpoint('steps')).toBe(10_000);
  expect(repo.getObservations({ from: 0, to: 20_000 })).toHaveLength(1);
});

test('syncCollector second run reads from the previous checkpoint, no gap or overlap', () => {
  const repo = createRepository(createTestDb());
  const ranges: { from: number; to: number }[] = [];
  const source = (range: { from: number; to: number }) => {
    ranges.push(range);
    return [];
  };

  syncCollector(repo, 'steps', source, 10_000, 3_000);
  syncCollector(repo, 'steps', source, 20_000, 3_000);

  expect(ranges).toEqual([
    { from: 7_000, to: 10_000 },
    { from: 10_000, to: 20_000 },
  ]);
});
