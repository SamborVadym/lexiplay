import type { WordBuilderRound } from '../../../types/results';
import type { DailyStreak } from '../types/daily';
import type { ScoreUpdate, Scores } from '../types/scores';
import type { Stats } from '../types/stats';
import { advanceStreak, EMPTY_STREAK } from './daily';
import { scopeKey } from './scores';

/*
 * Signed in, the stats, best scores and daily streak are worked out from the account's rounds (the database keeps
 * every finished round, never totals), the same way the browser keeps them for a signed-out visitor.
 */

/** Games played, words found in all, and the best round. */
export const statsFromRounds = (rounds: readonly WordBuilderRound[]): Stats => ({
  games: rounds.length,
  totalWords: rounds.reduce((sum, { foundWords }) => sum + foundWords.length, 0),
  best: rounds.reduce((best, { foundWords }) => Math.max(best, foundWords.length), 0),
});

/** The best scores for one rule set: overall and per big word. */
export const scoresFromRounds = (rounds: readonly WordBuilderRound[], scope: string): Scores => {
  const words: Record<string, number> = {};
  let overall = 0;
  for (const { durationMinutes, minWordLength, bigWord, foundWords } of rounds) {
    if (scopeKey(durationMinutes, minWordLength) !== scope) continue;
    const score = foundWords.length;
    words[bigWord] = Math.max(words[bigWord] ?? 0, score);
    overall = Math.max(overall, score);
  }
  return { overall, words };
};

/** What a just-finished round did to the best scores: the bests before it and with it. */
export const scoreUpdateFromRounds = (
  rounds: readonly WordBuilderRound[],
  round: WordBuilderRound,
): ScoreUpdate => {
  const scope = scopeKey(round.durationMinutes, round.minWordLength);
  const previous = scoresFromRounds(
    rounds.filter(({ clientId }) => clientId !== round.clientId),
    scope,
  );
  const current = scoresFromRounds([round, ...rounds.filter(({ clientId }) => clientId !== round.clientId)], scope);
  return { previous, current, isNewBest: round.foundWords.length > (previous.words[round.bigWord] ?? 0) };
};

/** The daily streak, replayed from the days a daily round was finished. */
export const streakFromRounds = (rounds: readonly WordBuilderRound[]): DailyStreak =>
  [...new Set(rounds.flatMap(({ dailyDate }) => (dailyDate ? [dailyDate] : [])))]
    .sort()
    .reduce(advanceStreak, EMPTY_STREAK);
