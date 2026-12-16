import type { GameSettings, Settings } from '../types/settings';
import { DEFAULT_LEVEL, parseLevel } from './learner';

export const DURATION_OPTIONS = [1, 3, 5] as const;
export const MIN_LENGTH_OPTIONS = [3, 4, 5] as const;
export const DEFAULT_SETTINGS: Settings = {
  durationMinutes: 3,
  minWordLength: 3,
  animations: true,
  sound: true,
  level: DEFAULT_LEVEL,
};

const KEY = 'word-builder:settings';

/** Keeps only valid values, so a hand-edited or old stored value can't break the game. */
export const parseSettings = (raw: unknown): Settings => {
  const value = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const minutes = value['durationMinutes'];
  const durationMinutes = DURATION_OPTIONS.find((option) => option === minutes) ?? DEFAULT_SETTINGS.durationMinutes;
  const minWordLength =
    MIN_LENGTH_OPTIONS.find((option) => option === value['minWordLength']) ?? DEFAULT_SETTINGS.minWordLength;
  const animations = typeof value['animations'] === 'boolean' ? value['animations'] : DEFAULT_SETTINGS.animations;
  const sound = typeof value['sound'] === 'boolean' ? value['sound'] : DEFAULT_SETTINGS.sound;
  return { durationMinutes, minWordLength, animations, sound, level: parseLevel(value['level']) };
};

export const loadSettings = (storage: Storage = sessionStorage): Settings => {
  try {
    return parseSettings(JSON.parse(storage.getItem(KEY) ?? 'null'));
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings: Settings, storage: Storage = sessionStorage): void => {
  try {
    storage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Storage full or blocked: the settings just won't survive a reload.
  }
};

/** The `theme-color` of the browser bar for each theme (the page background). */

/** A saved value is used only when it is exactly what the game would keep (no unknown or invalid fields). */
export const isGameSettings = (value: unknown): value is GameSettings => {
  if (typeof value !== 'object' || value === null) return false;
  const { level: _level, ...parsed } = parseSettings(value);
  return JSON.stringify(parsed) === JSON.stringify(value);
};
