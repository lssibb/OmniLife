import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { parseImport } from '../validation/schemas';
import { buildExport, serializeExport } from './export';

test('buildExport wraps observations in a versioned envelope', () => {
  const data = buildExport([], 123);
  expect(data.version).toBe(1);
  expect(data.exportedAt).toBe(123);
  expect(data.observations).toEqual([]);
});

test('serializeExport produces JSON that parseImport accepts', () => {
  const json = serializeExport(buildExport([], 123));
  expect(parseImport(json).version).toBe(1);
});

test('journal survives an export/import round-trip, soft-deletes included', () => {
  const src = createRepository(createTestDb());
  src.append([
    {
      metricId: 'steps',
      timestamp: 1000,
      value: 10,
      textValue: null,
      meta: null,
    },
    {
      metricId: 'mood',
      timestamp: 2000,
      value: 4,
      textValue: null,
      meta: null,
    },
  ]);
  const first = src.getObservations({ from: 0, to: 3000 })[0];
  if (!first) throw new Error('expected an observation');
  src.correct(first.id, { value: 20, textValue: null, meta: null });

  const json = serializeExport(
    buildExport(src.getAllObservations(), Date.now()),
  );
  const data = parseImport(json);

  const dst = createRepository(createTestDb());
  dst.importObservations(data.observations);

  expect(dst.getAllObservations()).toEqual(src.getAllObservations());
});
