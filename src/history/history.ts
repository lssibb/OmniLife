import type { Repository } from '../db/repository';
import type { Metric } from '../metrics/registry';

const DAY = 86_400_000;

// The [from, to] range covering `days` calendar days ending with the day that
// contains `now`, with the day boundary offset applied.
export function lastDaysRange(
  now: number,
  days: number,
  tzOffsetMin = 0,
): { from: number; to: number } {
  const off = tzOffsetMin * 60_000;
  const todayStart = Math.floor((now + off) / DAY) * DAY - off;
  return { from: todayStart - (days - 1) * DAY, to: todayStart + DAY - 1 };
}

function dayKey(dayStart: number, tzOffsetMin: number): string {
  return new Date(dayStart + tzOffsetMin * 60_000).toISOString().slice(0, 10);
}

// A continuous daily series for one metric, for the History screen's charts
// (spec §4). Days without observations come back as 0 so the chart has no gaps.
export function buildHistorySeries(
  repo: Repository,
  metrics: Metric[],
  metricId: string,
  range: { from: number; to: number },
  tzOffsetMin = 0,
): { day: string; value: number }[] {
  const metric = metrics.find((m) => m.id === metricId);
  if (!metric) throw new Error(`unknown metric ${metricId}`);

  const rows = repo.getDailyAggregates({
    metricId,
    from: range.from,
    to: range.to,
    aggregation: metric.aggregation,
    tzOffsetMin,
  });
  const byDay = new Map(rows.map((r) => [r.day, r.value]));

  const series: { day: string; value: number }[] = [];
  for (let ts = range.from; ts <= range.to; ts += DAY) {
    const day = dayKey(ts, tzOffsetMin);
    series.push({ day, value: byDay.get(day) ?? 0 });
  }
  return series;
}
