import type { MessageKey } from './i18n';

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
