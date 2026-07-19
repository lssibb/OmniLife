// Presentation helpers for the Today screen. Grouping is done by hand with a
// regular space so output is deterministic and locale-independent (the mockup's
// "8 432", "1 240 ₽"). Numbers render in JetBrains Mono at the call site.

function groupThousands(n: number): string {
  return Math.trunc(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatCount(n: number): string {
  return groupThousands(n);
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${String(hours)}ч ${String(rest)}м` : `${String(rest)}м`;
}

export function formatMoney(kopecks: number): string {
  return `${groupThousands(Math.round(kopecks / 100))} ₽`;
}
