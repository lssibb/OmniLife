import type { Repository } from '../db/repository';
import { parseMeta } from '../validation/schemas';

// The [from, to] millisecond range of the calendar month containing `now`,
// with the day/month boundary offset applied (matches the journal's timestamps).
export function monthRange(
  now: number,
  tzOffsetMin = 0,
): { from: number; to: number } {
  const off = tzOffsetMin * 60_000;
  const d = new Date(now + off);
  const from = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - off;
  const to = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - off - 1;
  return { from, to };
}

export type FinanceView = {
  totalKopecks: number;
  byCategory: { category: string; kopecks: number }[];
};

// Sum this month's live expenses by category (spec §5). Rows with malformed or
// missing meta are dropped, not counted.
export function buildFinanceView(
  repo: Repository,
  now: number,
  tzOffsetMin = 0,
): FinanceView {
  const range = monthRange(now, tzOffsetMin);
  const totals = new Map<string, number>();
  let totalKopecks = 0;

  for (const obs of repo.getObservations(range)) {
    if (obs.metricId !== 'expense' || obs.value === null || obs.meta === null) {
      continue;
    }
    const meta = parseMeta('expense', obs.meta);
    const category = meta?.category;
    if (category === undefined) continue;

    totals.set(category, (totals.get(category) ?? 0) + obs.value);
    totalKopecks += obs.value;
  }

  const byCategory = [...totals.entries()]
    .map(([category, kopecks]) => ({ category, kopecks }))
    .sort((a, b) => b.kopecks - a.kopecks);

  return { totalKopecks, byCategory };
}
