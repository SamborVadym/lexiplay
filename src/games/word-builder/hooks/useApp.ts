import { useState } from 'react';
import { useDictionary } from './useDictionary';
import { useSavedWordsStore } from './useSavedWords';
import { useSettings } from './useSettings';

/** Top-level state: dictionary, settings, saved words, and which page is open. */
export const useApp = () => {
  const dictionary = useDictionary();
  const { settings, update } = useSettings();
  const savedWords = useSavedWordsStore();
  const [page, setPage] = useState<'game' | 'settings' | 'words'>('game');
  const [playing, setPlaying] = useState(false);

  return {
    dictionary,
    settings,
    savedWords,
    updateSettings: update,
    page,
    playing,
    onPlayingChange: setPlaying,
    closePage: () => setPage('game'),
    /** The bookmark opens "My words", and closes it when it is open. */
    toggleWords: () => setPage((current) => (current === 'words' ? 'game' : 'words')),
    /** The gear opens settings, and closes them when they are open. */
    toggleSettings: () => setPage((current) => (current === 'settings' ? 'game' : 'settings')),
  };
};
