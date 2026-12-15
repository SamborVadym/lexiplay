import { createContext, useContext, useMemo } from 'react';
import type { Language, Translate } from '../types/i18n';
import { translator } from '../utils/i18n';

/** The interface language, set by `App` from the settings. English where nobody provides one (components rendered alone in tests). */
export const LanguageContext = createContext<Language>('en');

/** `t('key', { count: 3 })` in the interface language. */
export const useI18n = (): { language: Language; t: Translate } => {
  const language = useContext(LanguageContext);
  return { language, t: useMemo(() => translator(language), [language]) };
};
