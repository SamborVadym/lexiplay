import type { PersonalRecords } from '../types/stats';

const count = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Reads a list of `{ [keyName]: n, [valueName]: n }` rows; null when any row is not one. */
const pairs = <A extends string, B extends string>(raw: unknown, first: A, second: B): ReadonlyArray<Record<A | B, number>> | null => {
  if (!Array.isArray(raw)) return null;
  const rows: Record<A | B, number>[] = [];
  for (const item of raw) {
    if (!isRecord(item)) return null;
    const a = count(item[first]);
    const b = count(item[second]);
    if (a === null || b === null) return null;
    rows.push({ [first]: a, [second]: b } as Record<A | B, number>);
  }
  return rows;
};

/** `my_totals()`'s answer as the player's records; null when it isn't one. */
export const parseTotals = (raw: unknown): PersonalRecords | null => {
  if (!isRecord(raw)) return null;
  const rounds = count(raw['rounds']);
  const tests = count(raw['tests']);
  const wordsFound = count(raw['words_found']);
  const bestWords = pairs(raw['best_words'], 'minutes', 'words');
  const bestWpm = pairs(raw['best_wpm'], 'seconds', 'wpm');
  if (rounds === null || tests === null || wordsFound === null || !bestWords || !bestWpm) return null;
  return { rounds, tests, wordsFound, bestWords, bestWpm };
};
