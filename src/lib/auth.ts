import type { AuthError, SupabaseClient, User } from '@supabase/supabase-js';
import type { Account, AuthOutcome, AuthStatus } from '../types/auth';
import type { MessageKey } from '../types/i18n';
import type { Role } from '../types/role';
import { DEFAULT_ROLE } from '../utils/role';

/** The few Supabase Auth error codes worth their own message; everything else gets the generic one. */
const ERROR_KEYS: Readonly<Record<string, MessageKey>> = {
  invalid_credentials: 'auth.error.invalidCredentials',
  email_not_confirmed: 'auth.error.emailNotConfirmed',
  user_already_exists: 'auth.error.userExists',
  email_exists: 'auth.error.userExists',
  weak_password: 'auth.error.weakPassword',
  over_email_send_rate_limit: 'auth.error.rateLimit',
  over_request_rate_limit: 'auth.error.rateLimit',
  same_password: 'auth.error.samePassword',
  reauthentication_needed: 'auth.error.reauthNeeded',
};

export const authErrorKey = (error: Pick<AuthError, 'code'>): MessageKey =>
  (error.code ? ERROR_KEYS[error.code] : undefined) ?? 'auth.error.generic';

export const toAccount = (user: User | null | undefined): Account | null => (user ? { id: user.id, email: user.email ?? '' } : null);

/** Who the session belongs to: nobody, a guest (an anonymous user, see `signInAsGuest`) or a member. */
export const statusOf = (user: User | null | undefined): AuthStatus => {
  if (!user) return 'signedOut';
  return user.is_anonymous ? 'guest' : 'signedIn';
};

/**
 * A guest session (Supabase anonymous sign-in) for playing a duel without an account: `ok`, `off` when anonymous
 * sign-ins are switched off in Supabase, or `failed`.
 */
export const signInAsGuest = async (client: SupabaseClient): Promise<'ok' | 'off' | 'failed'> => {
  try {
    const { error } = await client.auth.signInAnonymously();
    if (!error) return 'ok';
    return error.code === 'anonymous_provider_disabled' ? 'off' : 'failed';
  } catch {
    return 'failed';
  }
};

const failed = (error: unknown): AuthOutcome => ({
  ok: false,
  error: typeof error === 'object' && error !== null && 'code' in error ? authErrorKey(error as AuthError) : 'auth.error.generic',
});

export const signInWithPassword = async (client: SupabaseClient, email: string, password: string): Promise<AuthOutcome> => {
  try {
    const { error } = await client.auth.signInWithPassword({ email, password });
    return error ? failed(error) : { ok: true };
  } catch (error) {
    return failed(error);
  }
};

/** With email confirmation on (the Supabase default) there is no session yet: the visitor must open the emailed link. */
export const signUpWithPassword = async (
  client: SupabaseClient,
  email: string,
  password: string,
  redirectTo: string,
  role: Role = DEFAULT_ROLE,
): Promise<AuthOutcome> => {
  try {
    // The role goes along as user metadata; the database trigger takes it only if it is student or teacher.
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo, data: { role } } });
    if (error) return failed(error);
    return data.session ? { ok: true } : { ok: true, awaitingEmail: true };
  } catch (error) {
    return failed(error);
  }
};

/** Sends the confirmation email again (Supabase allows it about once a minute). */
export const resendConfirmation = async (client: SupabaseClient, email: string, redirectTo: string): Promise<AuthOutcome> => {
  try {
    const { error } = await client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectTo } });
    return error ? failed(error) : { ok: true, awaitingEmail: true };
  } catch (error) {
    return failed(error);
  }
};

/** Leaves the page for Google; Supabase brings the visitor back to `redirectTo` signed in. */
export const signInWithGoogle = async (client: SupabaseClient, redirectTo: string): Promise<AuthOutcome> => {
  try {
    const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    return error ? failed(error) : { ok: true };
  } catch (error) {
    return failed(error);
  }
};

/** Sets a new password for the signed-in person. */
export const changePassword = async (client: SupabaseClient, password: string): Promise<AuthOutcome> => {
  try {
    const { error } = await client.auth.updateUser({ password });
    return error ? failed(error) : { ok: true };
  } catch (error) {
    return failed(error);
  }
};

export const signOut = async (client: SupabaseClient): Promise<void> => {
  try {
    await client.auth.signOut();
  } catch {
    // Offline: the local session is gone anyway (onAuthStateChange reports SIGNED_OUT).
  }
};
