import { useCallback, useState } from 'react';
import { usePreference } from '../../../hooks/usePreference';
import type { PictureGroup, PictureSettings } from '../types/picture';
import { isPictureSettings, loadSettings, saveSettings } from '../utils/settings';

/** The group of pictures and the sound switch: kept in the tab, and in the account's preferences (`pictureMatch`) when signed in. */
export const usePictureSettings = () => {
  const [settings, setSettings] = useState<PictureSettings>(() => loadSettings());

  const apply = useCallback((next: PictureSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);
  usePreference('pictureMatch', settings, isPictureSettings, apply);

  return {
    settings,
    pickGroup: (group: PictureGroup) => apply({ ...settings, group }),
    toggleSound: () => apply({ ...settings, sound: !settings.sound }),
  };
};
