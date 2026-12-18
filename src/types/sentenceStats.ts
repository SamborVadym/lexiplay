/** Accuracy in one grammar topic: sentences finished and right on the first try. */
export type SentenceTopicStats = { topic: string; answered: number; firstTry: number };

/** A sentence the player keeps getting wrong, with how many times. */
export type TrickySentence = { id: string; sentence: string; translationUk: string; misses: number };

/** The player's Sentence Builder stats (`my_sentence_stats()`). Times in milliseconds; null before any. */
export type SentenceStats = {
  answered: number;
  solved: number;
  firstTry: number;
  averageMs: number | null;
  bestMs: number | null;
  /** The longest streak of sentences right on the first try. */
  best: number;
  /** The local calendar days (YYYY-MM-DD) with a sentence built. */
  days: readonly string[];
  topics: readonly SentenceTopicStats[];
  tricky: readonly TrickySentence[];
};
