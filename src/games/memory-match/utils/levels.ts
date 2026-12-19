import type { EnglishLevel } from '../../../types/learner';
import type { BoardLevel } from '../types/memory';

/** The profile's level picks the size of the words: short ones up to Elementary, long ones from Upper-intermediate. */
const LEVEL_MAP: Readonly<Record<EnglishLevel, BoardLevel>> = {
  beginner: 'easy',
  elementary: 'easy',
  'pre-intermediate': 'medium',
  intermediate: 'medium',
  'upper-intermediate': 'hard',
  advanced: 'hard',
};

export const boardLevelFor = (level: EnglishLevel): BoardLevel => LEVEL_MAP[level];
