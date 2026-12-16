import type { SupabaseClient } from '@supabase/supabase-js';
import { useRoundsStore } from '../store/roundsStore';
import type { DefinitionResult } from '../types/definitions';
import type { EnglishLevel } from '../types/learner';
import { fetchDefinition } from './definitions';
import { wantsTranslation } from './learner';

/** The Ukrainian translation of a word, or null when there is none (or no way to ask). */
export type TranslationLookup = (word: string) => Promise<string | null>;

/** Answers already asked of the database in this tab. */
const asked = new Map<string, string | null>();

/** Forgets the answers asked so far (for tests). */
export const clearTranslationCache = (): void => asked.clear();

/** A translation that came with a round already loaded (the big word and its answers), or undefined. */
const fromLoadedRounds = (word: string): string | undefined => {
  for (const round of Object.values(useRoundsStore.getState().rounds)) {
    const text = Object.hasOwn(round.translations, word) ? round.translations[word] : undefined;
    if (text) return text;
  }
  return undefined;
};

/**
 * Translations come from the database (`words.translation_uk`): first from the rounds the browser already has, then
 * from one small lookup per word, remembered for the tab. Without a database client there are none (the "?" then
 * shows the definition).
 */
export const createTranslationLookup =
  (client: SupabaseClient | null): TranslationLookup =>
  async (word) => {
    const loaded = fromLoadedRounds(word);
    if (loaded !== undefined) return loaded;
    if (asked.has(word)) return asked.get(word) ?? null;
    if (!client) return null;
    try {
      const { data, error } = await client.from('words').select('translation_uk').eq('word', word).maybeSingle();
      if (error) return null;
      const text = typeof data?.translation_uk === 'string' && data.translation_uk !== '' ? data.translation_uk : null;
      asked.set(word, text);
      return text;
    } catch {
      return null;
    }
  };

const noTranslation: TranslationLookup = () => Promise.resolve(null);

/** What "?" and the missed list show: a translation at low levels, the definition otherwise or when there is no translation. */
export const fetchHelp = async (
  word: string,
  level: EnglishLevel,
  definition: (word: string) => Promise<DefinitionResult> = fetchDefinition,
  translation: TranslationLookup = noTranslation,
): Promise<DefinitionResult> => {
  if (wantsTranslation(level)) {
    const text = await translation(word);
    if (text !== null) return { status: 'found', entries: [{ partOfSpeech: '', text }] };
  }
  return definition(word);
};
