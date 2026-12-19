import type { MessageKey } from '../types/i18n';

/** The line of praise under the stars: every round gets a kind word, more for more stars. */
export const praiseKey = (stars: number, total: number): MessageKey => {
  if (stars === total) return 'results.perfect';
  return stars >= total * 0.6 ? 'results.good' : 'results.practice';
};

const WRONG = ['round.wrong.0', 'round.wrong.1', 'round.wrong.2', 'round.wrong.3'] as const;

/**
 * The hint after a wrong word: it names the word tapped and asks for another, in a different kind wording from picture
 * to picture; after two wrong words, it says the last one is right (there are only three).
 */
export const wrongHint = (step: number, wrong: readonly string[]): [MessageKey, { word?: string }] | null => {
  const last = wrong.at(-1);
  if (last === undefined) return null;
  if (wrong.length >= 2) return ['round.lastWord', {}];
  return [WRONG[step % WRONG.length] as MessageKey, { word: last }];
};
