import type { Repository } from '../db/repository';
import type { Metric } from '../metrics/registry';

const DAY = 86_400_000;

// The [from, to] millisecond range of the calendar day containing `now`, with
// the day boundary offset applied so it matches the repository's aggregation.
export function todayRange(
  now: number,
  tzOffsetMin = 0,
): { from: number; to: number } {
  const off = tzOffsetMin * 60_000;
  const from = Math.floor((now + off) / DAY) * DAY - off;
  return { from, to: from + DAY - 1 };
}

// The day summary the Today screen renders (spec §5). Raw values — formatting
// happens at the render site with the format helpers.
export type TodayView = {
  observationCount: number;
  steps: number;
  screenTimeMin: number;
  activeMin: number;
  expensesKopecks: number;
};

function dailyValue(
  repo: Repository,
  metrics: Metric[],
  metricId: string,
  range: { from: number; to: number },
  tzOffsetMin: number,
): number {
  const metric = metrics.find((m) => m.id === metricId);
  if (!metric) throw new Error(`unknown metric ${metricId}`);
  const rows = repo.getDailyAggregates({
    metricId,
    from: range.from,
    to: range.to,
    aggregation: metric.aggregation,
    tzOffsetMin,
  });
  return rows[0]?.value ?? 0;
}

export function buildTodayView(
  repo: Repository,
  metrics: Metric[],
  now: number,
  tzOffsetMin = 0,
): TodayView {
  const range = todayRange(now, tzOffsetMin);
  return {
    observationCount: repo.getObservations(range).length,
    steps: dailyValue(repo, metrics, 'steps', range, tzOffsetMin),
    screenTimeMin: dailyValue(
      repo,
      metrics,
      'screen_time_total',
      range,
      tzOffsetMin,
    ),
    activeMin: dailyValue(repo, metrics, 'active_minutes', range, tzOffsetMin),
    expensesKopecks: dailyValue(repo, metrics, 'expense', range, tzOffsetMin),
  };
}
