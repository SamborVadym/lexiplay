import type { SupabaseClient } from '@supabase/supabase-js';
import type { DefinitionEntry, DefinitionResult } from '../types/definitions';
import type { FetchDeps } from '../types/network';
import { cacheDefinition, getCachedDefinition } from './definitionCache';
import { DICTIONARY_API, LOOKUP_TIMEOUT_MS } from './onlineDictionary';

const MAX_ENTRIES = 2;

/** The definitions the database keeps for a word (the big words), or null when it has none (or no way to ask). */
export type StoredDefinitions = (word: string) => Promise<DefinitionEntry[] | null>;

const none: StoredDefinitions = () => Promise.resolve(null);

/** Answers already asked of the database in this tab. */
const asked = new Map<string, DefinitionEntry[] | null>();

/** Forgets the answers asked so far (for tests). */
export const clearStoredDefinitions = (): void => asked.clear();

const isEntry = (value: unknown): value is DefinitionEntry =>
  isRecord(value) && typeof value['partOfSpeech'] === 'string' && typeof value['text'] === 'string' && value['text'] !== '';

/** One small lookup in `words.definitions` per word, remembered for the tab. A failed lookup is not remembered. */
export const createStoredDefinitions =
  (client: SupabaseClient | null): StoredDefinitions =>
  async (word) => {
    if (asked.has(word)) return asked.get(word) ?? null;
    if (!client) return null;
    try {
      const { data, error } = await client.from('words').select('definitions').eq('word', word).maybeSingle();
      if (error) return null;
      const raw: unknown = data?.definitions;
      const entries = Array.isArray(raw) ? raw.filter(isEntry).slice(0, MAX_ENTRIES) : [];
      const value = entries.length > 0 ? entries : null;
      asked.set(word, value);
      return value;
    } catch {
      return null;
    }
  };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Takes the first definition of the first two parts of speech from a dictionaryapi.dev answer. */
export const parseDefinitions = (json: unknown): DefinitionEntry[] => {
  if (!Array.isArray(json)) return [];
  const entries: DefinitionEntry[] = [];
  for (const item of json) {
    const meanings = isRecord(item) && Array.isArray(item['meanings']) ? item['meanings'] : [];
    for (const meaning of meanings) {
      if (!isRecord(meaning) || !Array.isArray(meaning['definitions'])) continue;
      const first: unknown = meaning['definitions'][0];
      const text = isRecord(first) ? first['definition'] : undefined;
      if (typeof text !== 'string' || text === '') continue;
      const partOfSpeech = typeof meaning['partOfSpeech'] === 'string' ? meaning['partOfSpeech'] : '';
      if (!entries.some((entry) => entry.partOfSpeech === partOfSpeech)) entries.push({ partOfSpeech, text });
    }
  }
  return entries.slice(0, MAX_ENTRIES);
};

const toResult = (entries: DefinitionEntry[] | null): DefinitionResult =>
  entries === null ? { status: 'missing' } : { status: 'found', entries };

/** Cache first, then dictionaryapi.dev. Failures are "unavailable" (not cached), never an exception. */
export const fetchDefinition = async (
  word: string,
  { fetchFn = (...args) => fetch(...args), storage, timeoutMs = LOOKUP_TIMEOUT_MS, stored = none }: FetchDeps & { stored?: StoredDefinitions } = {},
): Promise<DefinitionResult> => {
  // Every big word has a definition in the database, so its tooltip never goes to the free online dictionary.
  const own = await stored(word);
  if (own) return { status: 'found', entries: own };

  const cached = getCachedDefinition(word, storage);
  if (cached !== undefined) return toResult(cached);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn(`${DICTIONARY_API}${encodeURIComponent(word)}`, { signal: controller.signal });
    if (response.status === 404) {
      cacheDefinition(word, null, storage);
      return { status: 'missing' };
    }
    if (response.status !== 200) return { status: 'unavailable' };
    const entries = parseDefinitions(await response.json());
    const value = entries.length > 0 ? entries : null;
    cacheDefinition(word, value, storage);
    return toResult(value);
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
};
