import type { TypingTestRecord, WordBuilderRound } from '../../src/types/results';

/** A finished round and a typing test to use in tests. */
export const ROUND: WordBuilderRound = {
  clientId: 'c-1',
  playedAt: '2026-12-15T10:00:00.000Z',
  durationMinutes: 3,
  minWordLength: 3,
  bigWord: 'trouble',
  dailyDate: '2026-12-15',
  foundWords: ['rot', 'tub'],
  missedCount: 40,
};

export const TEST: TypingTestRecord = {
  clientId: 't-1',
  playedAt: '2026-12-15T10:05:00.000Z',
  durationS: 60,
  variant: 'paragraphs',
  stopOnError: true,
  wpm: 52.5,
  rawWpm: 55,
  accuracy: 97.4,
  mistakes: 6,
};
