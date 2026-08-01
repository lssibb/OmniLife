import { expect, test } from 'vitest';
import type { Observation } from '../db/repository';
import { toCsv } from './csv';

const OBS: Observation = {
  id: 'a1',
  metricId: 'steps',
  timestamp: 1000,
  value: 8432,
  textValue: null,
  meta: null,
  createdAt: 2000,
  deletedAt: null,
};

test('toCsv writes a header row even with no observations', () => {
  expect(toCsv([])).toBe(
    'id,metricId,timestamp,value,textValue,meta,createdAt,deletedAt',
  );
});

test('toCsv renders an observation as a row, nulls as empty fields', () => {
  expect(toCsv([OBS]).split('\n')[1]).toBe('a1,steps,1000,8432,,,2000,');
});

test('toCsv quotes fields containing a comma', () => {
  const row = toCsv([{ ...OBS, textValue: 'хлеб, молоко' }]).split('\n')[1];
  expect(row).toBe('a1,steps,1000,8432,"хлеб, молоко",,2000,');
});

test('toCsv escapes embedded quotes by doubling them', () => {
  const row = toCsv([{ ...OBS, textValue: 'он сказал "да"' }]).split('\n')[1];
  expect(row).toBe('a1,steps,1000,8432,"он сказал ""да""",,2000,');
});

test('toCsv quotes fields containing a newline', () => {
  const csv = toCsv([{ ...OBS, textValue: 'первая\nвторая' }]);
  expect(csv).toContain('"первая\nвторая"');
  // The quoted newline must not be mistaken for a record separator.
  expect(csv.split('\n')).toHaveLength(3);
});
