import type { DefinitionEntry } from '../types/definitions';

const KEY = 'word-builder:definitions';

/** An array is a found definition, null means the dictionary has none. */
type Cache = Record<string, DefinitionEntry[] | null>;

const readCache = (storage: Storage): Cache => {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? '{}');
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Cache) : {};
  } catch {
    return {};
  }
};

/** undefined = never looked up. */
export const getCachedDefinition = (
  word: string,
  storage: Storage = sessionStorage,
): DefinitionEntry[] | null | undefined => {
  const value = readCache(storage)[word];
  return Array.isArray(value) || value === null ? value : undefined;
};

export const cacheDefinition = (
  word: string,
  entries: DefinitionEntry[] | null,
  storage: Storage = sessionStorage,
): void => {
  try {
    storage.setItem(KEY, JSON.stringify({ ...readCache(storage), [word]: entries }));
  } catch {
    // Storage full or blocked: caching is only an optimisation.
  }
};
