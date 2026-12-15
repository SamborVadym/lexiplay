import { useCallback, useEffect, useState } from 'react';
import type { Language } from '../types/i18n';
import type { EnglishLevel } from '../types/learner';
import type { Settings } from '../types/settings';
import { applySettings, loadSettings, saveSettings } from '../utils/settings';

/** Theme, interface language and English level; applied to the page and saved in sessionStorage on every change. */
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

  const setLevel = useCallback((level: EnglishLevel) => {
    setSettings((current) => ({ ...current, level }));
  }, []);

  /** Takes over values from elsewhere at once (the profile, after signing in). */
  const adopt = useCallback((values: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...values }));
  }, []);

  return { settings, toggleTheme, setLanguage, setLevel, adopt };
};
