import type { Stats } from '../types/stats';

const KEY = 'word-builder:stats';
export const EMPTY_STATS: Stats = { games: 0, totalWords: 0, best: 0 };

const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0);

export const readStats = (storage: Storage = sessionStorage): Stats => {
  try {
    const value: unknown = JSON.parse(storage.getItem(KEY) ?? 'null');
    if (typeof value !== 'object' || value === null) return EMPTY_STATS;
    const entry = value as Record<string, unknown>;
    return { games: count(entry['games']), totalWords: count(entry['totalWords']), best: count(entry['best']) };
  } catch {
    return EMPTY_STATS;
  }
};

/** Adds a finished round (its number of words) and returns the new stats. */
export const recordGame = (score: number, storage: Storage = sessionStorage): Stats => {
  const previous = readStats(storage);
  const next: Stats = {
    games: previous.games + 1,
    totalWords: previous.totalWords + score,
    best: Math.max(previous.best, score),
  };
  try {
    storage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked or full: the stats just aren't remembered.
  }
  return next;
};

/** Average words found per round, to one decimal place. */
export const averageWords = ({ games, totalWords }: Stats): number =>
  games === 0 ? 0 : Math.round((totalWords / games) * 10) / 10;
