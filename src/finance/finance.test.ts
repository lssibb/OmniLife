import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { buildExpenseObservation } from '../expense/expense';
import { buildFinanceView, monthRange } from './finance';

test('monthRange covers the calendar month containing now', () => {
  const now = Date.UTC(2023, 6, 15); // 15 July 2023
  expect(monthRange(now, 0)).toEqual({
    from: Date.UTC(2023, 6, 1),
    to: Date.UTC(2023, 7, 1) - 1,
  });
});

test('buildFinanceView totals expenses per category for the month, biggest first', () => {
  const repo = createRepository(createTestDb());
  const now = Date.UTC(2023, 6, 15);
  repo.append([
    buildExpenseObservation(840, 'еда', Date.UTC(2023, 6, 10)),
    buildExpenseObservation(400, 'еда', Date.UTC(2023, 6, 12)),
    buildExpenseObservation(400, 'транспорт', Date.UTC(2023, 6, 14)),
    // Previous month — excluded.
    buildExpenseObservation(999, 'еда', Date.UTC(2023, 5, 20)),
  ]);
  // A non-expense observation in the month — ignored.
  repo.append([
    {
      metricId: 'steps',
      timestamp: Date.UTC(2023, 6, 11),
      value: 5000,
      textValue: null,
      meta: null,
    },
  ]);

  const view = buildFinanceView(repo, now, 0);

  expect(view.totalKopecks).toBe(164000);
  expect(view.byCategory).toEqual([
    { category: 'еда', kopecks: 124000 },
    { category: 'транспорт', kopecks: 40000 },
  ]);
});
