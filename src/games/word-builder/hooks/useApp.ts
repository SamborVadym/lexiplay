import { useState } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import type { Settings } from '../types/settings';
import { useDictionary } from './useDictionary';
import { useSavedWordsStore } from './useSavedWords';
import { usePreference } from '../../../hooks/usePreference';
import { isGameSettings } from '../utils/settings';
import { useSettings } from './useSettings';

/** With the database, rounds come one at a time: the whole bundled dictionary is loaded only if the database fails. */
const NO_DICTIONARY = (): Promise<ReadonlySet<string>> => Promise.resolve(new Set<string>());

/** Top-level state: dictionary, settings (the level comes from Lexiplay), saved words, and which page is open. */
export const useApp = () => {
  const client = useSupabase();
  const dictionary = useDictionary(client ? NO_DICTIONARY : undefined);
  const { settings: own, update } = useSettings();
  // The English level is Lexiplay's (the profile's when signed in), not the game's own: one level for every game.
  const level = useAppStore((state) => state.settings.level);
  const setLevel = useAppStore((state) => state.setLevel);
  const settings: Settings = { ...own, level };
  // The game's own settings follow the account (not the level: that one is Lexiplay's).
  const { level: _ignored, ...gameSettings } = own;
  usePreference('wordBuilder', gameSettings, isGameSettings, update);
  const updateSettings = ({ level: nextLevel, ...rest }: Partial<Settings>) => {
    if (nextLevel) setLevel(nextLevel);
    if (Object.keys(rest).length > 0) update(rest);
  };
  const savedWords = useSavedWordsStore();
  const [page, setPage] = useState<'game' | 'settings' | 'words'>('game');
  const [playing, setPlaying] = useState(false);

  return {
    dictionary,
    settings,
    savedWords,
    updateSettings,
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
