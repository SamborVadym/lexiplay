import { DEFAULT_ROLE, parseRole } from './role';
import type { Profile, ProfileRow, ProfileUpdate } from '../types/profile';
import type { Settings } from '../types/settings';
import { LANGUAGES } from './i18n';
import { isLevel } from './learner';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** A database row → Profile; unknown or missing values count as not chosen. */
export const parseProfile = (row: unknown): Profile => {
  const value = isRecord(row) ? row : {};
  const level = value['english_level'];
  const language = LANGUAGES.find((option) => option.value === value['ui_language'])?.value ?? null;
  return { level: isLevel(level) ? level : null, language };
};

const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);

/** A whole database row: settings, photo path and names. Columns a not-yet-run migration would add simply read as null. */
export const parseProfileRow = (row: unknown): ProfileRow => {
  const value = isRecord(row) ? row : {};
  return {
    settings: parseProfile(value),
    avatarPath: text(value['avatar_path']),
    identity: { firstName: text(value['first_name']), lastName: text(value['last_name']), nickname: text(value['nickname']) },
    // Without the column (its migration not run yet) nobody is asked: everyone counts as the default.
    role: 'role' in value ? parseRole(value['role']) : DEFAULT_ROLE,
    preferences: isRecord(value['preferences']) ? value['preferences'] : null,
    showOnLeaderboards: value['show_on_leaderboards'] !== false,
  };
};

/** The profile's chosen values, to put into the settings (the profile wins on sign-in). */
export const settingsFromProfile = (profile: Profile): Partial<Settings> => ({
  ...(profile.level ? { level: profile.level } : {}),
  ...(profile.language ? { language: profile.language } : {}),
});

/** What to write so the profile matches the settings; null when it already does. */
export const profileUpdate = (settings: Settings, profile: Profile): ProfileUpdate | null => {
  const update: ProfileUpdate = {
    ...(settings.level === profile.level ? {} : { english_level: settings.level }),
    ...(settings.language === profile.language ? {} : { ui_language: settings.language }),
  };
  return Object.keys(update).length > 0 ? update : null;
};

/** The profile after an update was written. */
export const applyProfileUpdate = (profile: Profile, update: ProfileUpdate): Profile => ({
  level: update.english_level ?? profile.level,
  language: update.ui_language ?? profile.language,
});
