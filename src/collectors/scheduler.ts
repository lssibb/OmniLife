import type { NewObservationInput, Repository } from '../db/repository';

type FetchRange = { from: number; to: number };

// A collector's data source (Health Connect, UsageStats, …) reads observations
// for a time range. Injected so the scheduler stays testable without natives.
type CollectorSource = (range: FetchRange) => NewObservationInput[];

// The half-open range [from, to) a collector should read now: from its
// checkpoint, or a backfill window on the first run (spec §4).
export function computeFetchRange(
  checkpoint: number | null,
  now: number,
  backfillMs: number,
): FetchRange {
  return { from: checkpoint ?? now - backfillMs, to: now };
}

// Run one collector: read the outstanding range from the source, append the
// observations to the journal, and advance the checkpoint. A missed run just
// widens the next range — data is never lost or double-counted (risk R2).
export function syncCollector(
  repo: Repository,
  collectorId: string,
  source: CollectorSource,
  now: number,
  backfillMs: number,
): void {
  const range = computeFetchRange(
    repo.getCheckpoint(collectorId),
    now,
    backfillMs,
  );
  repo.append(source(range));
  repo.setCheckpoint(collectorId, range.to);
}
