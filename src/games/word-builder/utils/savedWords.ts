const KEY = 'word-builder:saved-words';

/**
 * Where saved words live. The one place to change: it is `sessionStorage` for now, so the list is gone when the tab
 * closes.
 */
export const savedWordsStorage = (): Storage => window.sessionStorage;

/** Newest first. Anything that is not a list of strings is ignored. */
export const readSavedWords = (storage: Storage = savedWordsStorage()): string[] => {
  try {
    const value: unknown = JSON.parse(storage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

export const writeSavedWords = (words: readonly string[], storage: Storage = savedWordsStorage()): void => {
  try {
    storage.setItem(KEY, JSON.stringify(words));
  } catch {
    // Storage full or blocked: the list just won't survive a reload.
  }
};

/** Adds the word at the top, or takes it out when it is already saved. */
export const toggleWord = (words: readonly string[], word: string): string[] =>
  words.includes(word) ? words.filter((saved) => saved !== word) : [word, ...words];

export const removeWord = (words: readonly string[], word: string): string[] => words.filter((saved) => saved !== word);
