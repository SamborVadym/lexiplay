import { createContext, useContext, useEffect, useState } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { addSavedWords, fetchSavedWords, removeSavedWord } from '../../../lib/savedWords';
import { useAppStore } from '../../../store/appStore';
import { readSavedWords, removeWord, toggleWord, writeSavedWords } from '../utils/savedWords';

export type SavedWords = {
  words: readonly string[];
  isSaved: (word: string) => boolean;
  toggle: (word: string) => void;
  remove: (word: string) => void;
};

/**
 * The saved-words list, owned by `useApp` and shared through `SavedWordsContext`. Signed in, the list is the account's:
 * words saved in this tab are added to it, and every change is written to it too (the tab's copy stays as a cache).
 */
export const useSavedWordsStore = (): SavedWords => {
  const [words, setWords] = useState<string[]>(() => readSavedWords());
  const client = useSupabase();
  const userId = useAppStore((state) => (state.auth.status === 'signedIn' ? (state.auth.account?.id ?? null) : null));
  const account = client && userId ? client : null;

  useEffect(() => {
    writeSavedWords(words);
  }, [words]);

  useEffect(() => {
    // Runs again for another account, so each person gets their own list.
    if (!client || !userId) return undefined;
    let current = true;
    const load = async () => {
      await addSavedWords(client, readSavedWords());
      const saved = await fetchSavedWords(client);
      if (current && saved) setWords(saved);
    };
    void load();
    return () => {
      current = false;
    };
  }, [client, userId]);

  return {
    words,
    isSaved: (word) => words.includes(word),
    toggle: (word) => {
      const adding = !words.includes(word);
      setWords((current) => toggleWord(current, word));
      if (account) void (adding ? addSavedWords(account, [word]) : removeSavedWord(account, word));
    },
    remove: (word) => {
      setWords((current) => removeWord(current, word));
      if (account) void removeSavedWord(account, word);
    },
  };
};

const EMPTY: SavedWords = { words: [], isSaved: () => false, toggle: () => {}, remove: () => {} };

export const SavedWordsContext = createContext<SavedWords>(EMPTY);

export const useSavedWords = (): SavedWords => useContext(SavedWordsContext);
