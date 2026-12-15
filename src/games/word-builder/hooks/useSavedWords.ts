import { createContext, useContext, useEffect, useState } from 'react';
import { readSavedWords, removeWord, toggleWord, writeSavedWords } from '../utils/savedWords';

export type SavedWords = {
  words: readonly string[];
  isSaved: (word: string) => boolean;
  toggle: (word: string) => void;
  remove: (word: string) => void;
};

/** The saved-words list, owned by `useApp` and shared through `SavedWordsContext`. */
export const useSavedWordsStore = (): SavedWords => {
  const [words, setWords] = useState<string[]>(() => readSavedWords());

  useEffect(() => {
    writeSavedWords(words);
  }, [words]);

  return {
    words,
    isSaved: (word) => words.includes(word),
    toggle: (word) => setWords((current) => toggleWord(current, word)),
    remove: (word) => setWords((current) => removeWord(current, word)),
  };
};

const EMPTY: SavedWords = { words: [], isSaved: () => false, toggle: () => {}, remove: () => {} };

export const SavedWordsContext = createContext<SavedWords>(EMPTY);

export const useSavedWords = (): SavedWords => useContext(SavedWordsContext);
