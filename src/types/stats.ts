/** The platform's totals (refreshed every 10 minutes in the database). */
export type PlatformSummary = { players: number; rounds: number; tests: number; wordsFound: number; activeToday: number };

/** One day of the activity chart: how many results were played that day. */
export type ActivityDay = { day: string; count: number };

/** The signed-in player's streak and today's progress toward the daily goal. */
export type DailyProgress = { streak: number; today: number; goal: number; playedToday: boolean };

/** The player's best results and totals. */
export type PersonalRecords = {
  rounds: number;
  tests: number;
  wordsFound: number;
  /** Most words in one round, per round length (minutes), longest first. */
  bestWords: ReadonlyArray<{ minutes: number; words: number }>;
  /** Fastest test, per test length (seconds), longest first. */
  bestWpm: ReadonlyArray<{ seconds: number; wpm: number }>;
};
