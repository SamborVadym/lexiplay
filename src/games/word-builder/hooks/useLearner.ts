import { createContext, useCallback, useContext } from 'react';
import type { DefinitionResult } from '../types/definitions';
import type { EnglishLevel } from '../types/learner';
import { DEFAULT_LEVEL, wantsTranslation } from '../utils/learner';
import { fetchHelp } from '../utils/translations';

/**
 * The learner's English level. It lives here and in `settings.level` only: when registration arrives and the level moves to
 * the profile, change where `App` takes the value from; everything else reads it through this hook.
 */
export const LearnerContext = createContext<EnglishLevel>(DEFAULT_LEVEL);

export const useLearner = () => {
  const level = useContext(LearnerContext);
  return { level, translates: wantsTranslation(level) };
};

/** The lookup behind every "?": stable while the level stays the same. */
export const useHelp = (): ((word: string) => Promise<DefinitionResult>) => {
  const { level } = useLearner();
  return useCallback((word: string) => fetchHelp(word, level), [level]);
};
