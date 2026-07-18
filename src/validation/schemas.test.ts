import { expect, test } from 'vitest';
import { STARTER_METRICS, type Metric } from '../metrics/registry';
import { parseImport, parseMeta, valueSchemaForMetric } from './schemas';

function metric(id: string): Metric {
  const m = STARTER_METRICS.find((x) => x.id === id);
  if (!m) throw new Error(`no metric ${id}`);
  return m;
}

test('number metric accepts a number and rejects a string', () => {
  const schema = valueSchemaForMetric(metric('steps'));
  expect(schema.safeParse(5000).success).toBe(true);
  expect(schema.safeParse('5000').success).toBe(false);
});

test('money metric accepts an integer of kopecks and rejects a fractional value', () => {
  const schema = valueSchemaForMetric(metric('expense'));
  expect(schema.safeParse(1050).success).toBe(true);
  expect(schema.safeParse(10.5).success).toBe(false);
});

test('enum metric accepts a listed option and rejects an unlisted one', () => {
  const schema = valueSchemaForMetric(metric('mood'));
  expect(schema.safeParse('3').success).toBe(true);
  expect(schema.safeParse('7').success).toBe(false);
});

test('boolean metric accepts a boolean and rejects a string', () => {
  const schema = valueSchemaForMetric(metric('productive_day'));
  expect(schema.safeParse(true).success).toBe(true);
  expect(schema.safeParse('yes').success).toBe(false);
});

test('text metric accepts a string', () => {
  const schema = valueSchemaForMetric(metric('day_note'));
  expect(schema.safeParse('хороший день').success).toBe(true);
});

test('parseMeta validates an expense category', () => {
  expect(parseMeta('expense', JSON.stringify({ category: 'food' }))).toEqual({
    category: 'food',
  });
});

test('parseMeta returns null when expense meta lacks a category', () => {
  expect(parseMeta('expense', JSON.stringify({ note: 'x' }))).toBeNull();
});

test('parseMeta returns null for malformed json', () => {
  expect(parseMeta('expense', '{not json')).toBeNull();
});

test('parseMeta validates a screen_time_app app name', () => {
  expect(
    parseMeta('screen_time_app', JSON.stringify({ app: 'com.example' })),
  ).toEqual({ app: 'com.example' });
});

test('parseMeta throws for a metric that has no meta schema', () => {
  expect(() => parseMeta('steps', '{}')).toThrow();
});

const OBS = {
  id: 'a',
  metricId: 'steps',
  timestamp: 1000,
  value: 10,
  textValue: null,
  meta: null,
  createdAt: 5,
  deletedAt: null,
};

test('parseImport accepts a valid export envelope', () => {
  const json = JSON.stringify({
    version: 1,
    exportedAt: 123,
    observations: [OBS],
  });
  const data = parseImport(json);
  expect(data.version).toBe(1);
  expect(data.observations).toHaveLength(1);
});

test('parseImport rejects an unknown version', () => {
  const json = JSON.stringify({ version: 2, exportedAt: 1, observations: [] });
  expect(() => parseImport(json)).toThrow();
});

test('parseImport rejects malformed json', () => {
  expect(() => parseImport('{not json')).toThrow();
});

test('parseImport rejects an observation missing required fields', () => {
  const json = JSON.stringify({
    version: 1,
    exportedAt: 1,
    observations: [{ id: 'a' }],
  });
  expect(() => parseImport(json)).toThrow();
});
