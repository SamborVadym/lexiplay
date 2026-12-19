import type { DayCounts } from './activity';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** `my_activity()`'s answer as results per local day; null when it isn't a list of `{ day, count }`. */
export const parseActivityCounts = (raw: unknown): DayCounts | null => {
  if (!Array.isArray(raw)) return null;
  const counts = new Map<string, number>();
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) return null;
    const { day, count } = item as Record<string, unknown>;
    if (typeof day !== 'string' || !DAY.test(day) || typeof count !== 'number' || !Number.isInteger(count) || count < 1) return null;
    counts.set(day, count);
  }
  return counts;
};
