import { useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import { applySettings } from '../utils/settings';

/** Theme, interface language and English level, and the actions that change them (saved in sessionStorage by the store). */
export const useSettings = () => {
  const settings = useAppStore((state) => state.settings);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const setLevel = useAppStore((state) => state.setLevel);
  return { settings, toggleTheme, setLanguage, setLevel };
};

/** Puts the settings on the page (theme, language, browser bar colour) whenever they change. Used once, by the app. */
export const useApplySettings = (): void => {
  const settings = useAppStore((state) => state.settings);
  useEffect(() => applySettings(settings), [settings]);
};
