import type { Observation } from '../db/repository';
import { EXPORT_VERSION, type ExportData } from '../validation/schemas';

// Wrap the full journal in a versioned envelope for backup (spec §1, risk R5).
export function buildExport(
  observations: Observation[],
  exportedAt: number,
): ExportData {
  return { version: EXPORT_VERSION, exportedAt, observations };
}

export function serializeExport(data: ExportData): string {
  return JSON.stringify(data);
}
