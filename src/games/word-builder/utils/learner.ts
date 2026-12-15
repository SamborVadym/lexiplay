import type { EnglishLevel } from '../types/learner';

/** In order, lowest first. */
export const LEVELS: readonly { value: EnglishLevel }[] = [
  { value: 'beginner' },
  { value: 'elementary' },
  { value: 'pre-intermediate' },
  { value: 'intermediate' },
  { value: 'upper-intermediate' },
  { value: 'advanced' },
];

/** Players who haven't chosen see definitions, as before. */
export const DEFAULT_LEVEL: EnglishLevel = 'intermediate';

export const parseLevel = (raw: unknown): EnglishLevel => LEVELS.find(({ value }) => value === raw)?.value ?? DEFAULT_LEVEL;

const LAST_TRANSLATED_LEVEL: EnglishLevel = 'pre-intermediate';

/** At pre-intermediate and below the "?" shows a Ukrainian translation instead of an English definition, so people learn. */
export const wantsTranslation = (level: EnglishLevel): boolean =>
  LEVELS.findIndex(({ value }) => value === level) <= LEVELS.findIndex(({ value }) => value === LAST_TRANSLATED_LEVEL);
