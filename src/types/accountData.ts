/** Everything the account holds, as the person downloads it. */
export type DataExport = {
  exportedAt: string;
  email: string;
  profile: Record<string, unknown> | null;
  wordBuilderRounds: unknown[];
  typingTests: unknown[];
  savedWords: unknown[];
  /** Daily challenge attempts: the words typed in each and when. */
  challengeSessions: unknown[];
  /** Every word found in Word Builder: when first, and how often. */
  collectedWords: unknown[];
  /** Duels the person made or joined (their turns are in challengeSessions). */
  duels: unknown[];
  /** Which league group the person was in each week. */
  leagueWeeks: unknown[];
  /** How each finished week ended: tier, place, points, moved up or down. */
  leagueResults: unknown[];
  /** English Traps visits: traps answered, right, and the longest streak. */
  trapsRuns: unknown[];
  /** English Grammar Quiz visits: questions answered, right, and the longest streak. */
  grammarRuns: unknown[];
  /** Sentence Builder visits: sentences finished, solved, right on the first try, and the longest streak. */
  sentenceRuns: unknown[];
  /** Every Sentence Builder sentence finished: which one, solved, right on the first try, and the time. */
  sentenceAnswers: unknown[];
  /** Memory Match boards: flips, wrong pairs, the time and whether it counted (never the board's layout). */
  memoryRuns: unknown[];
  /** Memory Match duels the person played (the boards and results stay in the duel's page). */
  memoryDuels: unknown[];
};

/** What the last action in the "Your data" section came to. */
export type DataNotice = 'exported' | 'exportFailed' | 'resultsDeleted' | 'deleteFailed' | 'saveFailed' | null;

/** Which deletion is waiting for a second click. */
export type DataConfirm = 'results' | 'account' | null;
