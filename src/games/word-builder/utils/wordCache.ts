const KEY = 'word-builder:online-lookups';

type Cache = Record<string, boolean>;

const readCache = (storage: Storage): Cache => {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? '{}');
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Cache) : {};
  } catch {
    return {};
  }
};

/** Remembers online answers for the tab's lifetime. true = real word, false = not a word. */
export const getCachedLookup = (word: string, storage: Storage = sessionStorage): boolean | null => {
  const value = readCache(storage)[word];
  return typeof value === 'boolean' ? value : null;
};

export const cacheLookup = (word: string, found: boolean, storage: Storage = sessionStorage): void => {
  try {
    storage.setItem(KEY, JSON.stringify({ ...readCache(storage), [word]: found }));
  } catch {
    // Storage full or blocked: caching is only an optimisation.
  }
};
