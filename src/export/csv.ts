import type { Observation } from '../db/repository';

const COLUMNS = [
  'id',
  'metricId',
  'timestamp',
  'value',
  'textValue',
  'meta',
  'createdAt',
  'deletedAt',
] as const;

// Quote a field only when it needs it (RFC 4180): embedded quotes are doubled.
function escapeField(value: string | number | null): string {
  if (value === null) return '';
  const s = String(value);
  if (!/[",\n]/.test(s)) return s;
  return `"${s.replace(/"/g, '""')}"`;
}

// Render the journal as CSV for export (spec §1). Money stays in kopecks and
// timestamps in unix ms — the same raw values the journal holds.
export function toCsv(observations: Observation[]): string {
  const rows = observations.map((o) =>
    COLUMNS.map((c) => escapeField(o[c])).join(','),
  );
  return [COLUMNS.join(','), ...rows].join('\n');
}
