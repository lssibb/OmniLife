import { z } from 'zod';
import type { NewObservationInput } from '../db/repository';
import type { Metric } from '../metrics/registry';
import { valueSchemaForMetric } from '../validation/schemas';

// The UI control a question is answered with, derived from the metric's type.
type SurveyInput =
  | { kind: 'scale'; options: string[] }
  | { kind: 'boolean' }
  | { kind: 'text' }
  | { kind: 'number' };

export type SurveyQuestion = {
  metricId: string;
  label: string;
  input: SurveyInput;
};

function inputForMetric(metric: Metric): SurveyInput {
  switch (metric.valueType) {
    case 'enum': {
      if (!metric.enumOptions) {
        throw new Error(`enum metric ${metric.id} has no enumOptions`);
      }
      return { kind: 'scale', options: metric.enumOptions };
    }
    case 'boolean':
      return { kind: 'boolean' };
    case 'text':
      return { kind: 'text' };
    case 'number':
    case 'money':
      return { kind: 'number' };
  }
}

// Build the daily survey from the metric registry (spec §5) — questions are
// never hardcoded in the UI; a new survey question is a new survey metric.
export function generateSurvey(metrics: Metric[]): SurveyQuestion[] {
  return metrics
    .filter((m) => m.source === 'survey')
    .map((m) => ({ metricId: m.id, label: m.name, input: inputForMetric(m) }));
}

// Turn a validated survey answer into the columns of an observation. The
// enum answer is stored as the 1-based index of the chosen option so ordinal
// scales aggregate meaningfully (spec §3).
function toObservation(
  metric: Metric,
  raw: unknown,
  timestamp: number,
): NewObservationInput {
  const base = { metricId: metric.id, timestamp, meta: null };
  switch (metric.valueType) {
    case 'number':
    case 'money':
      return { ...base, value: z.number().parse(raw), textValue: null };
    case 'boolean':
      return {
        ...base,
        value: z.boolean().parse(raw) ? 1 : 0,
        textValue: null,
      };
    case 'text':
      return { ...base, value: null, textValue: z.string().parse(raw) };
    case 'enum': {
      const answer = z.string().parse(raw);
      const options = metric.enumOptions ?? [];
      return { ...base, value: options.indexOf(answer) + 1, textValue: null };
    }
  }
}

// Validate the survey answers against the registry and turn them into an
// observation batch for repository.append. Unanswered questions and answers
// for non-survey metrics are ignored; an invalid answer throws (spec §6.1).
export function buildSurveyObservations(
  metrics: Metric[],
  answers: Record<string, unknown>,
  timestamp: number,
): NewObservationInput[] {
  const result: NewObservationInput[] = [];
  for (const metric of metrics) {
    if (metric.source !== 'survey' || !(metric.id in answers)) continue;
    const raw = valueSchemaForMetric(metric).parse(answers[metric.id]);
    result.push(toObservation(metric, raw, timestamp));
  }
  return result;
}
