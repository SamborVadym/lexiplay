import { useCallback, useEffect, useState } from 'react';
import type { Language } from '../types/i18n';
import type { Settings } from '../types/settings';
import { applySettings, loadSettings, saveSettings } from '../utils/settings';

/** The theme and the interface language; applied to the page and saved in sessionStorage on every change. */
export const useSettings = () => {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    applySettings(settings);
    saveSettings(settings);
  }, [settings]);

  const toggleTheme = useCallback(() => {
    setSettings((current) => ({ ...current, theme: current.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setLanguage = useCallback((language: Language) => {
    setSettings((current) => ({ ...current, language }));
  }, []);

  return { settings, toggleTheme, setLanguage };
};
