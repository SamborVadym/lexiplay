import type { EnglishLevel } from './learner';

/** Word Builder's own settings. The theme and the interface language are Lexiplay's. */
export type Settings = {
  durationMinutes: number;
  minWordLength: number;
  /** Shake the input when a word is rejected. */
  animations: boolean;
  /** Short sounds for an accepted word, a rejected word and time's up. */
  sound: boolean;
  /** At pre-intermediate and below, "?" shows a Ukrainian translation. Moves to the profile once there is registration. */
  level: EnglishLevel;
};
