import type { SupabaseClient } from '@supabase/supabase-js';
import { useState, type FormEvent } from 'react';
import { resendConfirmation, signInWithGoogle, signInWithPassword, signUpWithPassword } from '../lib/auth';
import { isNicknameAvailable } from '../lib/identity';
import type { AuthMode, AuthOutcome, SignUpDetails, SignUpField } from '../types/auth';
import type { MessageKey } from '../types/i18n';
import { credentialField, emailError, newPasswordError, passwordStrength } from '../utils/credentials';
import { checkSignUpFields } from '../utils/signUp';
import { authRedirectUrl } from '../utils/supabaseConfig';
import { useSignUpDetails } from './useSignUpDetails';

/**
 * The sign-in dialog: sign in or create an account with email and password, or go to Google. Creating an account also
 * asks for the profile (nickname, names, level, language, role, daily goal, leaderboards); the nickname is checked
 * before the account is made. After creating an account
 * (or signing in before confirming the email) it switches to a "check your email" view that can send the link again.
 */
export const useSignIn = (client: SupabaseClient, onSignedIn: () => void) => {
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  /** Asked only when creating an account. */
  const details = useSignUpDetails();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  /** The sign-up field the error is about, when it is about one of them (the email and password are found from the key). */
  const [detailField, setDetailField] = useState<SignUpField | null>(null);
  /** The address the confirmation link went to; set = show the "check your email" view. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  /** The "check your email" view keeps only the address; the password is never kept. */
  const awaitEmail = (address: string) => {
    setSentTo(address);
    setPassword('');
  };

  const fail = (key: MessageKey | null, field: SignUpField | null = null) => {
    setError(key);
    setDetailField(field);
  };

  const run = async (address: string, attempt: () => Promise<AuthOutcome | MessageKey>) => {
    setBusy(true);
    fail(null);
    const outcome = await attempt();
    setBusy(false);
    if (typeof outcome === 'string') fail(outcome, 'nickname');
    else if (!outcome.ok) fail(outcome.error);
    else if (outcome.awaitingEmail) awaitEmail(address);
    else onSignedIn();
  };

  /** A nickname someone already has stops here, before the account is made; if it can't be checked, sign-up goes on. */
  const signUp = async (address: string, profile: SignUpDetails): Promise<AuthOutcome | MessageKey> => {
    if ((await isNicknameAvailable(client, profile.nickname)) === false) return 'identity.error.taken';
    return signUpWithPassword(client, address, password, authRedirectUrl(window.location), profile);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    // Signing in checks only the email: older accounts may have passwords from before the current rule.
    const problem = emailError(address) ?? (mode === 'signUp' ? newPasswordError(password) : null);
    if (problem) {
      fail(problem);
      return;
    }
    if (mode === 'signIn') {
      void run(address, () => signInWithPassword(client, address, password));
      return;
    }
    const checked = checkSignUpFields(details.fields);
    if (!checked.ok) {
      fail(checked.problem.key, checked.problem.field);
      return;
    }
    void run(address, () => signUp(address, checked.details));
  };

  /** From the "check your email" view (again), or from the form after "confirm your email first". */
  const resend = async () => {
    const address = sentTo ?? email.trim();
    setBusy(true);
    fail(null);
    setResent(false);
    const outcome = await resendConfirmation(client, address, authRedirectUrl(window.location));
    setBusy(false);
    if (!outcome.ok) {
      fail(outcome.error);
      return;
    }
    setResent(sentTo !== null);
    awaitEmail(address);
  };

  /** On success the browser is already on its way to Google, so the dialog stays as it is. */
  const continueWithGoogle = async () => {
    setBusy(true);
    fail(null);
    const outcome = await signInWithGoogle(client, authRedirectUrl(window.location));
    if (!outcome.ok) {
      setBusy(false);
      fail(outcome.error);
    }
  };

  /** Every switch of view starts clean: no typed email or password, no message. (Closing the dialog unmounts it.) */
  const showForm = (next: AuthMode) => {
    setMode(next);
    setEmail('');
    setPassword('');
    details.reset();
    fail(null);
    setSentTo(null);
    setResent(false);
    setBusy(false);
  };

  const switchMode = () => showForm(mode === 'signIn' ? 'signUp' : 'signIn');

  /** From the "check your email" view back to the sign-in form. */
  const backToSignIn = () => showForm('signIn');

  return {
    mode,
    email,
    password,
    details: details.fields,
    busy,
    error,
    sentTo,
    resent,
    canResend: error === 'auth.error.emailNotConfirmed',
    errorField: credentialField(error) ?? detailField,
    /** Shown while a new password is typed. */
    strength: mode === 'signUp' && password !== '' ? passwordStrength(password) : null,
    setEmail,
    setPassword,
    changeDetail: details.change,
    submit,
    resend,
    continueWithGoogle,
    switchMode,
    backToSignIn,
  };
};
