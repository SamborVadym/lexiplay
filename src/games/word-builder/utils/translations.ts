import type { DefinitionResult } from '../types/definitions';
import type { EnglishLevel } from '../types/learner';
import { fetchDefinition } from './definitions';
import { wantsTranslation } from './learner';

/** Bundled Ukrainian translations of the big words and every word of the offline dictionary: a separate chunk, loaded on first use, so it works offline. */
const loadBundled = async (): Promise<Record<string, string>> =>
  (await import('../data/word-translations.json')).default as Record<string, string>;

/** null when there is no translation (or the chunk can't load). */
export const fetchTranslation = async (word: string): Promise<string | null> => {
  const bundled = await loadBundled().catch((): Record<string, string> => ({}));
  return Object.hasOwn(bundled, word) ? (bundled[word] ?? null) : null;
};

/** What "?" and the missed list show: a translation at low levels, the definition otherwise or when there is no translation. */
export const fetchHelp = async (
  word: string,
  level: EnglishLevel,
  definition: (word: string) => Promise<DefinitionResult> = fetchDefinition,
): Promise<DefinitionResult> => {
  if (wantsTranslation(level)) {
    const text = await fetchTranslation(word);
    if (text !== null) return { status: 'found', entries: [{ partOfSpeech: '', text }] };
  }
  return definition(word);
};

/** For revising saved words: the translation whatever the English level, the definition when there is none. */
export const fetchTranslationFirst = (word: string): Promise<DefinitionResult> => fetchHelp(word, 'beginner');
