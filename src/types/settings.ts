import type { Language } from './i18n';
import type { EnglishLevel } from './learner';

export type Theme = 'dark' | 'light';

/** Kept in sessionStorage for everyone; when signed in, `language` and `level` also live in the profile. */
export type Settings = {
  theme: Theme;
  language: Language;
  level: EnglishLevel;
};
