import type { TrapsStats } from '../types/trapsStats';

const count = (value: unknown): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null);

/** `my_traps_stats()`'s answer; null when it isn't one. */
export const parseTrapsStats = (raw: unknown): TrapsStats | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  const data = raw as Record<string, unknown>;
  const best = count(data['best']);
  const answered = count(data['answered']);
  const correct = count(data['correct']);
  const runs = count(data['runs']);
  if (best === null || answered === null || correct === null || runs === null) return null;
  return { best, answered, correct, runs };
};

/** Right answers as a whole percentage; 0 with none answered. */
export const trapsAccuracy = ({ answered, correct }: TrapsStats): number => (answered === 0 ? 0 : Math.round((correct / answered) * 100));
