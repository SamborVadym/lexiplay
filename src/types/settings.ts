import type { Language } from './i18n';

export type Theme = 'dark' | 'light';

export type Settings = {
  theme: Theme;
  language: Language;
};
