import type { ScoreUpdate, Scores } from '../types/scores';

const KEY = 'word-builder:best-scores';
const EMPTY: Scores = { overall: 0, words: {} };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Best scores are kept per rule set (round length and minimum word length), because those change what is possible. */
export const scopeKey = (durationMinutes: number, minWordLength: number): string => `${durationMinutes}m-min${minWordLength}`;

export const readScores = (scope: string, storage: Storage = sessionStorage): Scores => {
  try {
    const all: unknown = JSON.parse(storage.getItem(KEY) ?? '{}');
    const entry = isRecord(all) ? all[scope] : undefined;
    if (!isRecord(entry) || !isRecord(entry['words'])) return EMPTY;
    const words: Record<string, number> = {};
    for (const [word, score] of Object.entries(entry['words'])) if (typeof score === 'number') words[word] = score;
    return { overall: typeof entry['overall'] === 'number' ? entry['overall'] : 0, words };
  } catch {
    return EMPTY;
  }
};

/** Saves a finished round and reports whether it beat the old best for that word. */
export const recordScore = (
  scope: string,
  bigWord: string,
  score: number,
  storage: Storage = sessionStorage,
): ScoreUpdate => {
  const previous = readScores(scope, storage);
  const before = previous.words[bigWord] ?? 0;
  const current: Scores = {
    overall: Math.max(previous.overall, score),
    words: { ...previous.words, [bigWord]: Math.max(before, score) },
  };
  try {
    const all: unknown = JSON.parse(storage.getItem(KEY) ?? '{}');
    storage.setItem(KEY, JSON.stringify({ ...(isRecord(all) ? all : {}), [scope]: current }));
  } catch {
    // Storage blocked or full: the score just isn't remembered.
  }
  return { previous, current, isNewBest: score > before };
};
