import { useEffect, useState } from 'react';
import type { Settings } from '../types/settings';
import { loadSettings, saveSettings } from '../utils/settings';

/** Player settings, kept in sessionStorage. */
export const useSettings = () => {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const update = (change: Partial<Settings>) => setSettings((current) => ({ ...current, ...change }));

  return { settings, update };
};
