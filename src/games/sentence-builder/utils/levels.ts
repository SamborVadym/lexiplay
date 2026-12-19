import type { EnglishLevel } from '../../../types/learner';
import type { SentenceLevel } from '../types/sentences';

export const SENTENCE_LEVELS: readonly SentenceLevel[] = ['A1', 'A2', 'B1', 'B2'];

/** The profile's levels, and the level of the sentences each one gets (the bank stops at B2). */
const LEVEL_MAP: Readonly<Record<EnglishLevel, SentenceLevel>> = {
  beginner: 'A1',
  elementary: 'A2',
  'pre-intermediate': 'B1',
  intermediate: 'B1',
  'upper-intermediate': 'B2',
  advanced: 'B2',
};

export const sentenceLevelFor = (level: EnglishLevel): SentenceLevel => LEVEL_MAP[level];

/** Up to A2 the Ukrainian translation is shown from the start; above it, it waits behind the hint button. */
export const translationOpenAt = (level: SentenceLevel): boolean => SENTENCE_LEVELS.indexOf(level) <= SENTENCE_LEVELS.indexOf('A2');

/** The sentences for a level come from the level itself and the one below it. */
export const levelWindow = (level: SentenceLevel): readonly SentenceLevel[] => {
  const index = SENTENCE_LEVELS.indexOf(level);
  return SENTENCE_LEVELS.slice(Math.max(0, index - 1), index + 1);
};

/** How far a sentence's level is from the game's level, for topping up a short pool. */
export const levelDistance = (a: SentenceLevel, b: SentenceLevel): number => Math.abs(SENTENCE_LEVELS.indexOf(a) - SENTENCE_LEVELS.indexOf(b));
