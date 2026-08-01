import type { Repository } from '../db/repository';
import { validateRegistry } from './registry';

// Put the metric registry into the database at startup (spec §3, §6.1). The
// registry is validated first, so an invalid definition never reaches the DB.
// Re-running is safe: changed definitions are overwritten, ids stay stable.
export function seedMetrics(repo: Repository, registry: unknown): void {
  repo.upsertMetrics(validateRegistry(registry));
}
