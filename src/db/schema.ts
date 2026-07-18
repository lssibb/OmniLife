import {
  index,
  integer,
  real,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

// Metric registry: a new metric is a row here, never a migration (spec §3).
export const metrics = sqliteTable('metrics', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  valueType: text('value_type', {
    enum: ['number', 'boolean', 'text', 'enum', 'money'],
  }).notNull(),
  unit: text('unit'),
  enumOptions: text('enum_options', { mode: 'json' }).$type<string[]>(),
  source: text('source', { enum: ['auto', 'manual', 'survey'] }).notNull(),
  aggregation: text('aggregation', {
    enum: ['sum', 'avg', 'last', 'count'],
  }).notNull(),
});

// The observation journal: one append-only table for everything (spec §3).
// Corrections are new rows + soft delete; values are never updated in place.
export const observations = sqliteTable(
  'observations',
  {
    id: text('id').primaryKey(), // uuid v7 — sorts by time, ready for future sync
    metricId: text('metric_id').notNull(),
    timestamp: integer('timestamp').notNull(), // unix ms, when the event happened
    value: real('value'), // numeric value (money in kopecks); null for text metrics
    textValue: text('text_value'),
    meta: text('meta'), // JSON string, validated per metricId in src/validation
    createdAt: integer('created_at').notNull(), // unix ms, when it was recorded
    deletedAt: integer('deleted_at'), // soft delete — required for future sync
  },
  (t) => [
    index('observations_metric_timestamp').on(t.metricId, t.timestamp),
    index('observations_created_at').on(t.createdAt),
  ],
);

// Per-collector bookmark: the unix-ms boundary up to which a collector has
// already read and written observations (spec §4). Lets a missed background
// run simply read a wider range instead of losing or duplicating data.
export const collectorCheckpoints = sqliteTable('collector_checkpoints', {
  collectorId: text('collector_id').primaryKey(),
  checkpoint: integer('checkpoint').notNull(),
  updatedAt: integer('updated_at').notNull(),
});
