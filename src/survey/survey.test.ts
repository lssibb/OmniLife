import { expect, test } from 'vitest';
import { createRepository } from '../db/repository';
import { createTestDb } from '../db/test-db';
import { STARTER_METRICS } from '../metrics/registry';
import { buildSurveyObservations, generateSurvey } from './survey';

test('generateSurvey produces one question per survey metric, in registry order', () => {
  const questions = generateSurvey(STARTER_METRICS);
  expect(questions.map((q) => q.metricId)).toEqual([
    'mood',
    'energy',
    'sleep_quality',
    'day_note',
    'productive_day',
  ]);
});

test('generateSurvey labels each question with the metric name', () => {
  const questions = generateSurvey(STARTER_METRICS);
  expect(questions.find((q) => q.metricId === 'mood')?.label).toBe(
    'Настроение',
  );
});

test('generateSurvey derives a scale input from an enum metric', () => {
  const questions = generateSurvey(STARTER_METRICS);
  expect(questions.find((q) => q.metricId === 'mood')?.input).toEqual({
    kind: 'scale',
    options: ['1', '2', '3', '4', '5'],
  });
});

test('generateSurvey derives a text input from a text metric', () => {
  const questions = generateSurvey(STARTER_METRICS);
  expect(questions.find((q) => q.metricId === 'day_note')?.input).toEqual({
    kind: 'text',
  });
});

test('generateSurvey derives a boolean input from a boolean metric', () => {
  const questions = generateSurvey(STARTER_METRICS);
  expect(questions.find((q) => q.metricId === 'productive_day')?.input).toEqual(
    {
      kind: 'boolean',
    },
  );
});

test('buildSurveyObservations converts an enum answer to its 1-based option index', () => {
  expect(buildSurveyObservations(STARTER_METRICS, { mood: '3' }, 1000)).toEqual(
    [
      {
        metricId: 'mood',
        timestamp: 1000,
        value: 3,
        textValue: null,
        meta: null,
      },
    ],
  );
});

test('buildSurveyObservations stores a text answer in textValue', () => {
  expect(
    buildSurveyObservations(
      STARTER_METRICS,
      { day_note: 'спокойный день' },
      1000,
    ),
  ).toEqual([
    {
      metricId: 'day_note',
      timestamp: 1000,
      value: null,
      textValue: 'спокойный день',
      meta: null,
    },
  ]);
});

test('buildSurveyObservations converts a boolean answer to 0 or 1', () => {
  expect(
    buildSurveyObservations(STARTER_METRICS, { productive_day: true }, 1000),
  ).toEqual([
    {
      metricId: 'productive_day',
      timestamp: 1000,
      value: 1,
      textValue: null,
      meta: null,
    },
  ]);
});

test('buildSurveyObservations skips unanswered questions', () => {
  expect(buildSurveyObservations(STARTER_METRICS, {}, 1000)).toEqual([]);
});

test('buildSurveyObservations ignores answers for non-survey metrics', () => {
  expect(
    buildSurveyObservations(STARTER_METRICS, { steps: 5000 }, 1000),
  ).toEqual([]);
});

test('buildSurveyObservations rejects an answer that fails the metric schema', () => {
  expect(() =>
    buildSurveyObservations(STARTER_METRICS, { mood: '9' }, 1000),
  ).toThrow();
});

test('survey answers persist through the repository into the journal', () => {
  const repo = createRepository(createTestDb());

  const batch = buildSurveyObservations(
    STARTER_METRICS,
    { mood: '4', day_note: 'ок' },
    1000,
  );
  repo.append(batch);

  const rows = repo.getObservations({ from: 0, to: 2000 });
  expect(rows.map((r) => r.metricId).sort()).toEqual(['day_note', 'mood']);
  expect(rows.find((r) => r.metricId === 'mood')?.value).toBe(4);
  expect(rows.find((r) => r.metricId === 'day_note')?.textValue).toBe('ок');
});
