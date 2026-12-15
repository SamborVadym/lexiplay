/** One finished Word Builder round, as the account keeps it. `playedAt` is an ISO time. */
export type WordBuilderRound = {
  clientId: string;
  playedAt: string;
  durationMinutes: number;
  minWordLength: number;
  bigWord: string;
  /** The day of the daily word (YYYY-MM-DD), or null for a normal round. */
  dailyDate: string | null;
  foundWords: string[];
  missedCount: number;
};

/** One finished Typing Speed Test. */
export type TypingTestRecord = {
  clientId: string;
  playedAt: string;
  durationS: number;
  variant: string;
  stopOnError: boolean;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  mistakes: number;
};

/** A result waiting to reach the account: played signed out, or a write that failed (offline). */
export type PendingResult =
  | { kind: 'word-builder'; result: WordBuilderRound }
  | { kind: 'typing-test'; result: TypingTestRecord };
