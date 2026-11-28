// Calendar quarters for the tax folder. Boundaries are in UTC and half open: a quarter starts at
// 00:00:00.000Z on its first day and ends just before 00:00:00.000Z on the next quarter's first
// day, so a payment belongs to exactly one quarter whatever the server's time zone.

export type Quarter = { year: number; q: 1 | 2 | 3 | 4 };

const PATTERN = /^(\d{4})-Q([1-4])$/;

export function quarterOf(date: Date): Quarter {
  return { year: date.getUTCFullYear(), q: (Math.floor(date.getUTCMonth() / 3) + 1) as Quarter["q"] };
}

/** "2026-Q4" from the address bar; anything else falls back to the quarter of `now`. */
export function parseQuarter(value: string | undefined, now = new Date()): Quarter {
  const match = value ? PATTERN.exec(value) : null;
  return match ? { year: Number(match[1]), q: Number(match[2]) as Quarter["q"] } : quarterOf(now);
}

export const quarterKey = ({ year, q }: Quarter) => `${year}-Q${q}`;
export const quarterLabel = ({ year, q }: Quarter) => `Q${q} ${year}`;

/** Start (included) and end (excluded) as ISO timestamps. */
export function quarterRange({ year, q }: Quarter): { start: string; end: string } {
  const start = new Date(Date.UTC(year, (q - 1) * 3, 1));
  const end = new Date(Date.UTC(year, q * 3, 1));
  return { start: start.toISOString(), end: end.toISOString() };
}

/** Whether a date ("2026-03-31") or timestamp ("2026-03-31T23:59:59Z") falls in the quarter. */
export function inQuarter(paidAt: string, quarter: Quarter): boolean {
  const time = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(paidAt) ? `${paidAt}T00:00:00Z` : paidAt);
  if (Number.isNaN(time)) return false;
  const { start, end } = quarterRange(quarter);
  return time >= Date.parse(start) && time < Date.parse(end);
}

/** The quarter of `now` and the ones before it, newest first. */
export function recentQuarters(now = new Date(), count = 4): Quarter[] {
  const quarters: Quarter[] = [];
  let { year, q } = quarterOf(now);
  for (let i = 0; i < count; i++) {
    quarters.push({ year, q });
    if (q === 1) {
      year -= 1;
      q = 4;
    } else q = (q - 1) as Quarter["q"];
  }
  return quarters;
}

export const csvFileName = (quarter: Quarter) => `zapy-tax-folder-${quarterKey(quarter)}.csv`;
