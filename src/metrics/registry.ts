import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { metrics } from '../db/schema';

// Metric schema derived from the Drizzle table (spec §6.1) — the table is the
// single source of truth; we never hand-write a duplicate of its shape.
const metricSchema = createSelectSchema(metrics);

export type Metric = z.infer<typeof metricSchema>;

const registrySchema = z.array(metricSchema);

// Validate the metric registry at startup (spec §6.1).
export function validateRegistry(input: unknown): Metric[] {
  return registrySchema.parse(input);
}

const SCALE_1_5 = ['1', '2', '3', '4', '5'];

// Starter metrics (spec §3). A new metric is a row here, never a migration.
export const STARTER_METRICS: Metric[] = [
  {
    id: 'steps',
    name: 'Шаги',
    valueType: 'number',
    unit: 'шаги',
    enumOptions: null,
    source: 'auto',
    aggregation: 'sum',
  },
  {
    id: 'active_minutes',
    name: 'Активные минуты',
    valueType: 'number',
    unit: 'мин',
    enumOptions: null,
    source: 'auto',
    aggregation: 'sum',
  },
  {
    id: 'screen_time_total',
    name: 'Экранное время',
    valueType: 'number',
    unit: 'мин',
    enumOptions: null,
    source: 'auto',
    aggregation: 'sum',
  },
  {
    id: 'screen_time_app',
    name: 'Экранное время приложения',
    valueType: 'number',
    unit: 'мин',
    enumOptions: null,
    source: 'auto',
    aggregation: 'sum',
  },
  {
    id: 'expense',
    name: 'Трата',
    valueType: 'money',
    unit: '₽',
    enumOptions: null,
    source: 'manual',
    aggregation: 'sum',
  },
  {
    id: 'mood',
    name: 'Настроение',
    valueType: 'enum',
    unit: null,
    enumOptions: SCALE_1_5,
    source: 'survey',
    aggregation: 'avg',
  },
  {
    id: 'energy',
    name: 'Энергия',
    valueType: 'enum',
    unit: null,
    enumOptions: SCALE_1_5,
    source: 'survey',
    aggregation: 'avg',
  },
  {
    id: 'sleep_quality',
    name: 'Качество сна',
    valueType: 'enum',
    unit: null,
    enumOptions: SCALE_1_5,
    source: 'survey',
    aggregation: 'avg',
  },
  {
    id: 'day_note',
    name: 'Заметка дня',
    valueType: 'text',
    unit: null,
    enumOptions: null,
    source: 'survey',
    aggregation: 'last',
  },
  {
    id: 'productive_day',
    name: 'Продуктивный день',
    valueType: 'boolean',
    unit: null,
    enumOptions: null,
    source: 'survey',
    aggregation: 'last',
  },
];
