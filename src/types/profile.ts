import type { Language } from './i18n';
import type { EnglishLevel } from './learner';
import type { Role } from './role';

/** A row of the `profiles` table as the app sees it. null = not chosen yet. */
export type Profile = { level: EnglishLevel | null; language: Language | null };

/** Everything the app reads from a profile row. */
export type ProfileRow = {
  settings: Profile;
  avatarPath: string | null;
  identity: Identity;
  role: Role | null;
  /** Settings that follow the person (theme, each game's settings), by name; null = the column isn't there yet. */
  preferences: Preferences | null;
  /** Listed on leaderboards (the person can hide themselves). */
  showOnLeaderboards: boolean;
};

/** The `preferences` column: each part's own settings under its name (for example `wordBuilder`). */
export type Preferences = Readonly<Record<string, unknown>>;

/** The columns the app may change (the table's grants allow only these). */
export type ProfileUpdate = { english_level?: EnglishLevel; ui_language?: Language };

/** Name (private) and nickname (public). null = not set. */
export type Identity = { firstName: string | null; lastName: string | null; nickname: string | null };

/** How saving the name and nickname went. */
export type IdentitySave = 'saved' | 'taken' | 'invalid' | 'failed';
