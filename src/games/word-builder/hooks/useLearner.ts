import { createContext, useCallback, useContext, useMemo } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import type { DefinitionResult } from '../types/definitions';
import type { EnglishLevel } from '../types/learner';
import { DEFAULT_LEVEL, wantsTranslation } from '../utils/learner';
import { createStoredDefinitions, fetchDefinition } from '../utils/definitions';
import { createTranslationLookup, fetchHelp, type TranslationLookup } from '../utils/translations';

/**
 * The learner's English level. It lives here and in `settings.level` only: when registration arrives and the level moves to
 * the profile, change where `App` takes the value from; everything else reads it through this hook.
 */
export const LearnerContext = createContext<EnglishLevel>(DEFAULT_LEVEL);

export const useLearner = () => {
  const level = useContext(LearnerContext);
  return { level, translates: wantsTranslation(level) };
};

/** The translations of words, from the database (none without Supabase): stable while the client stays the same. */
export const useTranslationLookup = (): TranslationLookup => {
  const client = useSupabase();
  return useMemo(() => createTranslationLookup(client), [client]);
};

/** Definitions: the database first (the big words), then the free online dictionary. Stable while the client stays the same. */
export const useDefinitionLookup = (): ((word: string) => Promise<DefinitionResult>) => {
  const client = useSupabase();
  return useMemo(() => {
    const stored = createStoredDefinitions(client);
    return (word: string) => fetchDefinition(word, { stored });
  }, [client]);
};

/** The lookup behind every "?": stable while the level stays the same. */
export const useHelp = (): ((word: string) => Promise<DefinitionResult>) => {
  const { level } = useLearner();
  const translation = useTranslationLookup();
  const definition = useDefinitionLookup();
  return useCallback((word: string) => fetchHelp(word, level, definition, translation), [level, translation, definition]);
};

/** For revising saved words: the translation whatever the English level, the definition when there is none. */
export const useTranslationFirst = (): ((word: string) => Promise<DefinitionResult>) => {
  const translation = useTranslationLookup();
  const definition = useDefinitionLookup();
  return useCallback((word: string) => fetchHelp(word, 'beginner', definition, translation), [translation, definition]);
};
