import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { observations } from '../db/schema';
import type { Metric } from '../metrics/registry';

// Build the Zod schema that validates a user-entered value for a metric
// (spec §6.1). Survey and expense inputs are validated with this, generated
// from the registry — no question or field type is hardcoded in the UI.
export function valueSchemaForMetric(metric: Metric): z.ZodType {
  switch (metric.valueType) {
    case 'number':
      return z.number();
    case 'money':
      return z.number().int(); // stored as an integer number of kopecks
    case 'boolean':
      return z.boolean();
    case 'text':
      return z.string();
    case 'enum': {
      const options = metric.enumOptions;
      if (!options) {
        throw new Error(`enum metric ${metric.id} has no enumOptions`);
      }
      return z
        .string()
        .refine((v) => options.includes(v), 'value is not an allowed option');
    }
  }
}

// Per-metric schemas for the observation `meta` JSON (spec §6.1).
const expenseMetaSchema = z.object({ category: z.string() });
const screenTimeAppMetaSchema = z.object({ app: z.string() });

function tryParseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// Parse and validate an observation's meta JSON for a metric. Malformed JSON or
// a shape mismatch yields null (logged and dropped by the caller, never a
// crash — spec §6.1). A metric with no declared meta schema is a programming
// error, so it throws.
export function parseMeta(
  metricId: string,
  raw: string,
): Record<string, string> | null {
  const json = tryParseJson(raw);
  if (json === undefined) return null;

  switch (metricId) {
    case 'expense': {
      const result = expenseMetaSchema.safeParse(json);
      return result.success ? result.data : null;
    }
    case 'screen_time_app': {
      const result = screenTimeAppMetaSchema.safeParse(json);
      return result.success ? result.data : null;
    }
    default:
      throw new Error(`no meta schema for metric ${metricId}`);
  }
}

// Versioned export envelope (spec §6.1: import is never accepted unvalidated).
export const EXPORT_VERSION = 1;

const observationSchema = createSelectSchema(observations);

const exportSchema = z.object({
  version: z.literal(EXPORT_VERSION),
  exportedAt: z.number(),
  observations: z.array(observationSchema),
});

export type ExportData = z.infer<typeof exportSchema>;

// Parse and validate an export file for import. Malformed JSON or a shape/version
// mismatch throws — nothing enters the journal unvalidated (spec §6.1).
export function parseImport(json: string): ExportData {
  const parsed: unknown = JSON.parse(json);
  return exportSchema.parse(parsed);
}
