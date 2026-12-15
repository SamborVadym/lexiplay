import { useMemo } from 'react';
import { useI18n as useLexiplayI18n } from '../../../hooks/useI18n';
import type { Language, Translate } from '../types/i18n';
import { translator } from '../utils/i18n';

/** `t('key', { count: 3 })` with Word Builder's texts, in Lexiplay's interface language. */
export const useI18n = (): { language: Language; t: Translate } => {
  const { language } = useLexiplayI18n();
  return { language, t: useMemo(() => translator(language), [language]) };
};
