import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { STARTER_METRICS } from '../metrics/registry';
import { buildTodayView, todayRange } from './today';

const DAY = 86_400_000;

test('todayRange covers the whole UTC day containing now', () => {
  expect(todayRange(5 * DAY + 1000, 0)).toEqual({
    from: 5 * DAY,
    to: 6 * DAY - 1,
  });
});

test('buildTodayView summarizes only today from the journal', () => {
  const repo = createRepository(createTestDb());
  const now = 5 * DAY + 1000;
  repo.append([
    {
      metricId: 'steps',
      timestamp: 5 * DAY + 100,
      value: 8000,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: 5 * DAY + 200,
      value: 432,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'expense',
      timestamp: 5 * DAY + 300,
      value: 84000,
      textValue: null,
      meta: '{"category":"food"}',
    },
    // Yesterday — must be excluded.
    {
      metricId: 'steps',
      timestamp: 4 * DAY + 100,
      value: 9999,
      textValue: null,
      meta: null,
    },
  ]);

  const view = buildTodayView(repo, STARTER_METRICS, now, 0);

  expect(view.steps).toBe(8432);
  expect(view.expensesKopecks).toBe(84000);
  expect(view.observationCount).toBe(3);
});
