import type { TypingTestRecord, WordBuilderRound } from '../types/results';
import type { ActivityDay, DailyProgress, PersonalRecords } from '../types/stats';

/** Results to play a day for the daily goal. */
export const DAILY_GOAL = 3;
/** Weeks in the profile's activity chart. */
export const ACTIVITY_WEEKS = 12;

type Played = { playedAt: string };

const pad = (value: number) => String(value).padStart(2, '0');

/** The local calendar day of a moment, as YYYY-MM-DD. */
export const dayKey = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const shiftDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** How many results were played on each local day. */
export const countByDay = (results: readonly Played[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  results.forEach(({ playedAt }) => {
    const key = dayKey(new Date(playedAt));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return counts;
};

/**
 * Days in a row with at least one result, up to today; a streak that reached yesterday still counts until today ends.
 */
export const dailyProgress = (results: readonly Played[], now: Date, goal = DAILY_GOAL): DailyProgress => {
  const counts = countByDay(results);
  const today = counts.get(dayKey(now)) ?? 0;
  let streak = 0;
  for (let day = today > 0 ? now : shiftDays(now, -1); counts.has(dayKey(day)); day = shiftDays(day, -1)) streak += 1;
  return { streak, today, goal, playedToday: today > 0 };
};

/** The last `weeks` whole weeks (Monday to Sunday) up to this week, day by day, oldest first. */
export const activityDays = (results: readonly Played[], now: Date, weeks = ACTIVITY_WEEKS): ActivityDay[] => {
  const counts = countByDay(results);
  const sinceMonday = (now.getDay() + 6) % 7;
  const start = shiftDays(now, -sinceMonday - (weeks - 1) * 7);
  return Array.from({ length: weeks * 7 }, (_, index) => {
    const day = dayKey(shiftDays(start, index));
    return { day, count: counts.get(day) ?? 0 };
  });
};

const bestBy = <T, K extends number>(items: readonly T[], key: (item: T) => K, value: (item: T) => number) => {
  const best = new Map<K, number>();
  items.forEach((item) => best.set(key(item), Math.max(best.get(key(item)) ?? 0, value(item))));
  return [...best.entries()].sort(([a], [b]) => b - a);
};

/** Best results and totals, from the account's rounds and tests. */
export const personalRecords = (rounds: readonly WordBuilderRound[], tests: readonly TypingTestRecord[]): PersonalRecords => ({
  rounds: rounds.length,
  tests: tests.length,
  wordsFound: rounds.reduce((sum, round) => sum + round.foundWords.length, 0),
  bestWords: bestBy(rounds, (round) => round.durationMinutes, (round) => round.foundWords.length).map(([minutes, words]) => ({ minutes, words })),
  bestWpm: bestBy(tests, (test) => test.durationS, (test) => test.wpm).map(([seconds, wpm]) => ({ seconds, wpm })),
});

/** The speeds of the last `limit` tests, oldest first, for the progress chart. */
export const speedTrend = (tests: readonly TypingTestRecord[], limit = 20): number[] =>
  [...tests]
    .sort((a, b) => Date.parse(a.playedAt) - Date.parse(b.playedAt))
    .slice(-limit)
    .map(({ wpm }) => wpm);

/** Points of a line chart for these values in a `width` × `height` box (the lowest value at the bottom). */
export const chartPoints = (values: readonly number[], width: number, height: number): string => {
  if (values.length === 0) return '';
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((value, index) => `${Math.round(index * step)},${Math.round(height - ((value - min) / span) * height)}`).join(' ');
};
