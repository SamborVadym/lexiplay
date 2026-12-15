import type { TypingTestRecord, WordBuilderRound } from '../types/results';

/**
 * The database rows of results. `deferred`: sent later than played (signed out, or offline), so the database keeps the
 * browser's time and leaves the row off leaderboards; a live row gets the server's time instead.
 */
export const toRoundRow = (round: WordBuilderRound, deferred: boolean) => ({
  client_id: round.clientId,
  played_at: round.playedAt,
  duration_minutes: round.durationMinutes,
  min_word_length: round.minWordLength,
  big_word: round.bigWord,
  daily_date: round.dailyDate,
  found_words: round.foundWords,
  missed_count: round.missedCount,
  deferred,
});

export const toTestRow = (test: TypingTestRecord, deferred: boolean) => ({
  client_id: test.clientId,
  played_at: test.playedAt,
  duration_s: test.durationS,
  variant: test.variant,
  stop_on_error: test.stopOnError,
  wpm: test.wpm,
  raw_wpm: test.rawWpm,
  accuracy: test.accuracy,
  mistakes: test.mistakes,
  deferred,
});

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const num = (value: unknown): number => (typeof value === 'number' ? value : Number(value));
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

/** A round read back from the database; null for anything that isn't one. */
export const fromRoundRow = (row: unknown): WordBuilderRound | null => {
  if (!isRecord(row) || typeof row['client_id'] !== 'string') return null;
  return {
    clientId: row['client_id'],
    playedAt: str(row['played_at']),
    durationMinutes: num(row['duration_minutes']),
    minWordLength: num(row['min_word_length']),
    bigWord: str(row['big_word']),
    dailyDate: typeof row['daily_date'] === 'string' ? row['daily_date'] : null,
    foundWords: Array.isArray(row['found_words']) ? row['found_words'].filter((w): w is string => typeof w === 'string') : [],
    missedCount: num(row['missed_count']),
  };
};

/** A typing test read back from the database (numeric columns may arrive as strings). */
export const fromTestRow = (row: unknown): TypingTestRecord | null => {
  if (!isRecord(row) || typeof row['client_id'] !== 'string') return null;
  return {
    clientId: row['client_id'],
    playedAt: str(row['played_at']),
    durationS: num(row['duration_s']),
    variant: str(row['variant']),
    stopOnError: row['stop_on_error'] === true,
    wpm: num(row['wpm']),
    rawWpm: num(row['raw_wpm']),
    accuracy: num(row['accuracy']),
    mistakes: num(row['mistakes']),
  };
};
