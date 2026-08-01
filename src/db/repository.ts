import { and, eq, gte, isNull, lte, sql } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import type { Db } from './client';
import { collectorCheckpoints, metrics, observations } from './schema';

// A new observation as supplied by a collector or form. Identity and
// bookkeeping columns (id, createdAt, deletedAt) are assigned by the repository.
export type NewObservationInput = {
  metricId: string;
  timestamp: number;
  value: number | null;
  textValue: string | null;
  meta: string | null;
};

export type Period = { from: number; to: number };

// A corrected value for an existing observation. The event it describes
// (metricId, timestamp) is unchanged — only the recorded value differs.
export type ObservationPatch = {
  value: number | null;
  textValue: string | null;
  meta: string | null;
};

// How a metric's values are folded into a single per-day number (spec §3).
type Aggregation = 'sum' | 'avg' | 'last' | 'count';

export type DailyAggregateQuery = {
  metricId: string;
  from: number;
  to: number;
  aggregation: Aggregation;
  tzOffsetMin?: number; // day boundary offset; defaults to UTC
};

export type DailyValue = { day: string; value: number };

// A full observation row as stored in the journal.
export type Observation = typeof observations.$inferSelect;

// A metric row as stored in the registry table.
type MetricRow = typeof metrics.$inferSelect;

// The single entry point for all database access (spec §4, §6.2).
export type Repository = ReturnType<typeof createRepository>;

export function createRepository(db: Db) {
  return {
    // Append a batch of observations to the journal.
    append(batch: NewObservationInput[]): void {
      if (batch.length === 0) return;
      const now = Date.now();
      db.insert(observations)
        .values(
          batch.map((o) => ({
            id: uuidv7(),
            metricId: o.metricId,
            timestamp: o.timestamp,
            value: o.value,
            textValue: o.textValue,
            meta: o.meta,
            createdAt: now,
            deletedAt: null,
          })),
        )
        .run();
    },

    // Correct an observation: soft-delete the original and append a new row
    // for the same event. The value is never updated in place (spec §3);
    // only the deletedAt tombstone is written on the original.
    correct(id: string, patch: ObservationPatch): void {
      const now = Date.now();
      const [existing] = db
        .select()
        .from(observations)
        .where(eq(observations.id, id))
        .all();
      if (!existing) return;

      db.update(observations)
        .set({ deletedAt: now })
        .where(eq(observations.id, id))
        .run();

      db.insert(observations)
        .values({
          id: uuidv7(),
          metricId: existing.metricId,
          timestamp: existing.timestamp,
          value: patch.value,
          textValue: patch.textValue,
          meta: patch.meta,
          createdAt: now,
          deletedAt: null,
        })
        .run();
    },

    // Every row in the journal, including soft-deleted ones — the complete
    // record for export and future sync. Ordered by id (uuid v7 → by time).
    getAllObservations(): Observation[] {
      return db.select().from(observations).orderBy(observations.id).all();
    },

    // Insert observation rows verbatim, preserving their ids and tombstones
    // (for import). Existing ids are left untouched — last-write-wins by uuid v7
    // is handled by a later sync layer, not here.
    importObservations(rows: Observation[]): void {
      if (rows.length === 0) return;
      db.insert(observations).values(rows).onConflictDoNothing().run();
    },

    // The metric registry as stored in the database.
    getMetrics(): MetricRow[] {
      return db.select().from(metrics).all();
    },

    // Write the registry, overwriting definitions that changed (upsert).
    upsertMetrics(rows: MetricRow[]): void {
      if (rows.length === 0) return;
      for (const row of rows) {
        db.insert(metrics)
          .values(row)
          .onConflictDoUpdate({ target: metrics.id, set: row })
          .run();
      }
    },

    // The unix-ms boundary a collector has read up to, or null if never run.
    getCheckpoint(collectorId: string): number | null {
      const [row] = db
        .select()
        .from(collectorCheckpoints)
        .where(eq(collectorCheckpoints.collectorId, collectorId))
        .all();
      return row?.checkpoint ?? null;
    },

    // Move a collector's checkpoint forward (upsert).
    setCheckpoint(collectorId: string, checkpoint: number): void {
      const now = Date.now();
      db.insert(collectorCheckpoints)
        .values({ collectorId, checkpoint, updatedAt: now })
        .onConflictDoUpdate({
          target: collectorCheckpoints.collectorId,
          set: { checkpoint, updatedAt: now },
        })
        .run();
    },

    // Live observations whose event time falls within the period, oldest first.
    getObservations(period: Period) {
      return db
        .select()
        .from(observations)
        .where(
          and(
            isNull(observations.deletedAt),
            gte(observations.timestamp, period.from),
            lte(observations.timestamp, period.to),
          ),
        )
        .orderBy(observations.timestamp)
        .all();
    },

    // Fold a metric's live observations into one value per calendar day.
    // The day boundary is applied in SQL via an explicit tz offset so the
    // result is deterministic and independent of the host timezone.
    getDailyAggregates(q: DailyAggregateQuery): DailyValue[] {
      const tz = q.tzOffsetMin ?? 0;
      const day = sql<string>`date((${observations.timestamp} + ${tz} * 60000) / 1000, 'unixepoch')`;
      const where = and(
        eq(observations.metricId, q.metricId),
        isNull(observations.deletedAt),
        gte(observations.timestamp, q.from),
        lte(observations.timestamp, q.to),
      );

      if (q.aggregation === 'last') {
        // SQLite guarantees a bare column selected alongside max() takes its
        // value from the row holding that maximum — the latest event of the day.
        const rows = db
          .select({
            day,
            value: observations.value,
            latest: sql<number>`max(${observations.timestamp})`,
          })
          .from(observations)
          .where(where)
          .groupBy(day)
          .orderBy(day)
          .all();
        return rows.map((r) => ({ day: r.day, value: r.value ?? 0 }));
      }

      const valueExpr =
        q.aggregation === 'count'
          ? sql<number | null>`count(*)`
          : q.aggregation === 'avg'
            ? sql<number | null>`avg(${observations.value})`
            : sql<number | null>`sum(${observations.value})`;

      const rows = db
        .select({ day, value: valueExpr })
        .from(observations)
        .where(where)
        .groupBy(day)
        .orderBy(day)
        .all();

      return rows.map((r) => ({ day: r.day, value: r.value ?? 0 }));
    },
  };
}
