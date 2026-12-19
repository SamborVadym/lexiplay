import type { PictureGroup, PictureSettings } from '../types/picture';

/** The groups on the start screen, in order. */
export const GROUPS: readonly PictureGroup[] = ['all', 'animals', 'food', 'things', 'nature', 'transport', 'clothes'];

export const DEFAULT_SETTINGS: PictureSettings = { group: 'all', sound: true };

/** sessionStorage key of the settings (the account keeps them under `pictureMatch`). */
export const SETTINGS_KEY = 'picture-match:settings';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Exactly what the game keeps: a known group and a sound switch, nothing else. */
export const isPictureSettings = (raw: unknown): raw is PictureSettings =>
  isRecord(raw) &&
  Object.keys(raw).length === 2 &&
  GROUPS.includes(raw['group'] as PictureGroup) &&
  typeof raw['sound'] === 'boolean';

/** The settings kept in this tab; the defaults when there are none or they can't be read. */
export const loadSettings = (storage: Storage = sessionStorage): PictureSettings => {
  try {
    const saved: unknown = JSON.parse(storage.getItem(SETTINGS_KEY) ?? 'null');
    return isPictureSettings(saved) ? saved : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = (settings: PictureSettings, storage: Storage = sessionStorage): void => {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or blocked: the choice just won't survive a reload.
  }
};
