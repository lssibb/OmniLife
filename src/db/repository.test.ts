import { expect, test } from 'vitest';
import { createTestDb } from './test-db';
import { createRepository } from './repository';

const DAY = 86_400_000; // ms in a day

test('append persists an observation and getObservations returns it', () => {
  const repo = createRepository(createTestDb());

  repo.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 5000,
      textValue: null,
      meta: null,
    },
  ]);

  const rows = repo.getObservations({ from: 0, to: 2000 });

  expect(rows).toHaveLength(1);
  expect(rows[0]?.metricId).toBe('steps');
  expect(rows[0]?.value).toBe(5000);
});

test('correct soft-deletes the original so only the corrected value is live', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 5000,
      textValue: null,
      meta: null,
    },
  ]);
  const original = repo.getObservations({ from: 0, to: 2000 })[0];
  if (!original) throw new Error('expected an observation to correct');

  repo.correct(original.id, { value: 6000, textValue: null, meta: null });

  const live = repo.getObservations({ from: 0, to: 2000 });
  expect(live).toHaveLength(1);
  expect(live[0]?.value).toBe(6000);
  expect(live[0]?.timestamp).toBe(1000);
});

test('getDailyAggregates sums values per day', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 10,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: 2000,
      value: 20,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: DAY + 1000,
      value: 5,
      textValue: null,
      meta: null,
    },
  ]);

  const daily = repo.getDailyAggregates({
    metricId: 'steps',
    from: 0,
    to: 2 * DAY,
    aggregation: 'sum',
  });

  expect(daily).toEqual([
    { day: '1970-01-01', value: 30 },
    { day: '1970-01-02', value: 5 },
  ]);
});

test('getDailyAggregates averages values per day', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 10,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: 2000,
      value: 20,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: DAY + 1000,
      value: 5,
      textValue: null,
      meta: null,
    },
  ]);

  const daily = repo.getDailyAggregates({
    metricId: 'steps',
    from: 0,
    to: 2 * DAY,
    aggregation: 'avg',
  });

  expect(daily).toEqual([
    { day: '1970-01-01', value: 15 },
    { day: '1970-01-02', value: 5 },
  ]);
});

test('getDailyAggregates counts observations per day', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 10,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: 2000,
      value: 20,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'steps',
      timestamp: DAY + 1000,
      value: 5,
      textValue: null,
      meta: null,
    },
  ]);

  const daily = repo.getDailyAggregates({
    metricId: 'steps',
    from: 0,
    to: 2 * DAY,
    aggregation: 'count',
  });

  expect(daily).toEqual([
    { day: '1970-01-01', value: 2 },
    { day: '1970-01-02', value: 1 },
  ]);
});

test('getDailyAggregates last takes the value at the latest timestamp in the day', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'mood',
      timestamp: 2000,
      value: 4,
      textValue: null,
      meta: null,
    },
    // Inserted after, but with an earlier event time: must be ignored by "last".
    { metricId: 'mood', timestamp: 500, value: 2, textValue: null, meta: null },
  ]);

  const daily = repo.getDailyAggregates({
    metricId: 'mood',
    from: 0,
    to: DAY,
    aggregation: 'last',
  });

  expect(daily).toEqual([{ day: '1970-01-01', value: 4 }]);
});

test('getDailyAggregates ignores soft-deleted observations after a correction', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 10,
      textValue: null,
      meta: null,
    },
  ]);
  const obs = repo.getObservations({ from: 0, to: DAY })[0];
  if (!obs) throw new Error('expected an observation');

  repo.correct(obs.id, { value: 100, textValue: null, meta: null });

  const daily = repo.getDailyAggregates({
    metricId: 'steps',
    from: 0,
    to: DAY,
    aggregation: 'sum',
  });

  // Only the corrected value counts, never 10 + 100.
  expect(daily).toEqual([{ day: '1970-01-01', value: 100 }]);
});

test('getAllObservations includes soft-deleted rows', () => {
  const repo = createRepository(createTestDb());
  repo.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 10,
      textValue: null,
      meta: null,
    },
  ]);
  const original = repo.getObservations({ from: 0, to: 2000 })[0];
  if (!original) throw new Error('expected an observation');
  repo.correct(original.id, { value: 20, textValue: null, meta: null });

  const all = repo.getAllObservations();
  expect(all).toHaveLength(2);
  expect(all.filter((r) => r.deletedAt !== null)).toHaveLength(1);
});

test('importObservations inserts rows verbatim, preserving ids', () => {
  const src = createRepository(createTestDb());
  src.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 10,
      textValue: null,
      meta: null,
    },
  ]);
  const rows = src.getAllObservations();

  const dst = createRepository(createTestDb());
  dst.importObservations(rows);

  expect(dst.getAllObservations()).toEqual(rows);
});

test('getCheckpoint returns null before a collector has run', () => {
  const repo = createRepository(createTestDb());
  expect(repo.getCheckpoint('steps')).toBeNull();
});

test('setCheckpoint persists a checkpoint that getCheckpoint reads back', () => {
  const repo = createRepository(createTestDb());
  repo.setCheckpoint('steps', 1_700_000_000_000);
  expect(repo.getCheckpoint('steps')).toBe(1_700_000_000_000);
});

test('setCheckpoint overwrites the previous checkpoint for a collector', () => {
  const repo = createRepository(createTestDb());
  repo.setCheckpoint('steps', 1000);
  repo.setCheckpoint('steps', 2000);
  expect(repo.getCheckpoint('steps')).toBe(2000);
});
