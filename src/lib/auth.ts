import type { AuthError, SupabaseClient, User } from '@supabase/supabase-js';
import type { Account, AuthOutcome, AuthStatus, SignUpDetails } from '../types/auth';
import type { MessageKey } from '../types/i18n';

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

/**
 * With email confirmation on (the Supabase default) there is no session yet: the visitor must open the emailed link.
 * The details go along as user metadata; the database trigger (`handle_new_user`) puts each one into the new profile
 * only if it passes the same rules as the profile form, and leaves out a nickname taken meanwhile.
 */
export const signUpWithPassword = async (
  client: SupabaseClient,
  email: string,
  password: string,
  redirectTo: string,
  details: SignUpDetails,
): Promise<AuthOutcome> => {
  try {
    const data = {
      role: details.role,
      nickname: details.nickname,
      first_name: details.firstName,
      last_name: details.lastName,
      english_level: details.level,
      ui_language: details.language,
      daily_goal: details.dailyGoal,
      show_on_leaderboards: details.showOnLeaderboards,
    };
    const { data: result, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo, data } });
    if (error) return failed(error);
    return result.session ? { ok: true } : { ok: true, awaitingEmail: true };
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
