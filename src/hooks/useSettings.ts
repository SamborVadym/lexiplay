import { useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import type { DailyGoal } from '../types/settings';
import { applySettings } from '../utils/settings';

/** Theme, interface language, English level and daily goal, and the actions that change them (saved in sessionStorage by the store). */
export const useSettings = () => {
  const settings = useAppStore((state) => state.settings);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const setLevel = useAppStore((state) => state.setLevel);
  const adoptSettings = useAppStore((state) => state.adoptSettings);
  const setDailyGoal = (dailyGoal: DailyGoal) => adoptSettings({ dailyGoal });
  return { settings, toggleTheme, setLanguage, setLevel, setDailyGoal };
};

/** Puts the settings on the page (theme, language, browser bar colour) whenever they change. Used once, by the app. */
export const useApplySettings = (): void => {
  const settings = useAppStore((state) => state.settings);
  useEffect(() => applySettings(settings), [settings]);
};
