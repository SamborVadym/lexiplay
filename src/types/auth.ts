import type { MessageKey } from './i18n';

/** `loading` until Supabase has said whether a session exists. */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export type Account = { id: string; email: string };

export type AuthMode = 'signIn' | 'signUp';

/** What a sign-in attempt led to, as text keys the dialog shows. */
export type AuthOutcome = { ok: true; notice?: MessageKey } | { ok: false; error: MessageKey };
