import type { EnglishLevel } from './learner';

/** Word Builder's own settings. The theme and the interface language are Sokeeable's. */
export type Settings = {
  durationMinutes: number;
  minWordLength: number;
  /** Shake the input when a word is rejected. */
  animations: boolean;
  /** Short sounds for an accepted word, a rejected word and time's up. */
  sound: boolean;
  /** At pre-intermediate and below, "?" shows a Ukrainian translation. Sokeeable's level (the profile's when signed in); `useApp` fills it in. */
  level: EnglishLevel;
};

/** The game's own settings (the level is Sokeeable's). */
export type GameSettings = Omit<Settings, 'level'>;
