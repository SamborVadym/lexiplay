import type { Language, MessageKey } from './i18n';
import type { EnglishLevel } from './learner';
import type { Role } from './role';
import type { DailyGoal } from './settings';

/**
 * `loading` until Supabase has said whether a session exists. `guest`: a Supabase anonymous user who opened a duel link
 * (they can only play duels; everywhere else the app treats them as signed out).
 */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn' | 'guest';

export type Account = { id: string; email: string };

export type AuthMode = 'signIn' | 'signUp';

/** What a sign-in attempt led to. `awaitingEmail`: the account exists but the emailed link must be opened first. */
export type AuthOutcome = { ok: true; awaitingEmail?: boolean } | { ok: false; error: MessageKey };

/** What the address told us when the visitor came back from an emailed link. */
export type AuthLanding = 'confirmed' | 'linkExpired' | 'linkFailed';

/** What the sign-up form asks besides the email and password: almost the whole profile (the photo needs an account). */
export type SignUpDetails = {
  nickname: string;
  firstName: string | null;
  lastName: string | null;
  role: Role;
  level: EnglishLevel;
  language: Language;
  dailyGoal: DailyGoal;
  showOnLeaderboards: boolean;
};

/** The sign-up form's fields as typed (the names and nickname are cleaned and checked on submit). */
export type SignUpFields = Omit<SignUpDetails, 'nickname' | 'firstName' | 'lastName'> & {
  nickname: string;
  firstName: string;
  lastName: string;
};

/** The sign-up form's fields that can have a problem of their own, besides the email and password. */
export type SignUpField = 'nickname' | 'firstName' | 'lastName';
