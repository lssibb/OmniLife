import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { STARTER_METRICS } from '../metrics/registry';
import { buildHistorySeries, lastDaysRange } from './history';

const DAY = 86_400_000;

test('lastDaysRange covers the given number of days ending with today', () => {
  expect(lastDaysRange(5 * DAY + 1000, 3, 0)).toEqual({
    from: 3 * DAY,
    to: 6 * DAY - 1,
  });
});

test('buildHistorySeries fills days without observations with zero', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'steps',
      timestamp: 3 * DAY + 100,
      value: 10,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: 5 * DAY + 100,
      value: 5,
      textValue: null,
      meta: null,
    },
  ]);

  const series = buildHistorySeries(
    repo,
    STARTER_METRICS,
    'steps',
    lastDaysRange(5 * DAY + 1000, 3, 0),
    0,
  );

  expect(series).toEqual([
    { day: '1970-01-04', value: 10 },
    { day: '1970-01-05', value: 0 },
    { day: '1970-01-06', value: 5 },
  ]);
});

test('buildHistorySeries folds values with the metric aggregation from the registry', () => {
  const repo = createRepository(createTestDb());
  // mood aggregates as avg, not sum.
  repo.append([
    {
      metricId: 'mood',
      timestamp: 5 * DAY + 100,
      value: 2,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'mood',
      timestamp: 5 * DAY + 200,
      value: 4,
      textValue: null,
      meta: null,
    },
  ]);

  const series = buildHistorySeries(
    repo,
    STARTER_METRICS,
    'mood',
    lastDaysRange(5 * DAY + 1000, 1, 0),
    0,
  );

  expect(series).toEqual([{ day: '1970-01-06', value: 3 }]);
});
