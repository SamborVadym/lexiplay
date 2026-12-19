import type { MessageKey } from '../types/i18n';

/** The line of praise under the stars: every round gets a kind word, more for more stars. */
export const praiseKey = (stars: number, total: number): MessageKey => {
  if (stars === total) return 'results.perfect';
  return stars >= total * 0.6 ? 'results.good' : 'results.practice';
};

