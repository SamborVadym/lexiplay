import type { SupabaseClient } from '@supabase/supabase-js';
import { useState, type FormEvent } from 'react';
import { resendConfirmation, signInWithGoogle, signInWithPassword, signUpWithPassword } from '../lib/auth';
import type { AuthMode, AuthOutcome } from '../types/auth';
import type { Role } from '../types/role';
import { DEFAULT_ROLE } from '../utils/role';
import type { MessageKey } from '../types/i18n';
import { credentialField, emailError, newPasswordError, passwordStrength } from '../utils/credentials';
import { authRedirectUrl } from '../utils/supabaseConfig';

/**
 * The sign-in dialog: sign in or create an account with email and password, or go to Google. After creating an account
 * (or signing in before confirming the email) it switches to a "check your email" view that can send the link again.
 */
export const useSignIn = (client: SupabaseClient, onSignedIn: () => void) => {
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  /** Asked only when creating an account. */
  const [role, setRole] = useState<Role>(DEFAULT_ROLE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  /** The address the confirmation link went to; set = show the "check your email" view. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  /** The "check your email" view keeps only the address; the password is never kept. */
  const awaitEmail = (address: string) => {
    setSentTo(address);
    setPassword('');
  };

  const run = async (address: string, attempt: () => Promise<AuthOutcome>) => {
    setBusy(true);
    setError(null);
    const outcome = await attempt();
    setBusy(false);
    if (!outcome.ok) setError(outcome.error);
    else if (outcome.awaitingEmail) awaitEmail(address);
    else onSignedIn();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    // Signing in checks only the email: older accounts may have passwords from before the current rule.
    const problem = emailError(address) ?? (mode === 'signUp' ? newPasswordError(password) : null);
    if (problem) {
      setError(problem);
      return;
    }
    void run(address, () =>
      mode === 'signIn'
        ? signInWithPassword(client, address, password)
        : signUpWithPassword(client, address, password, authRedirectUrl(window.location), role),
    );
  };

  /** From the "check your email" view (again), or from the form after "confirm your email first". */
  const resend = async () => {
    const address = sentTo ?? email.trim();
    setBusy(true);
    setError(null);
    setResent(false);
    const outcome = await resendConfirmation(client, address, authRedirectUrl(window.location));
    setBusy(false);
    if (!outcome.ok) {
      setError(outcome.error);
      return;
    }
    setResent(sentTo !== null);
    awaitEmail(address);
  };

  /** On success the browser is already on its way to Google, so the dialog stays as it is. */
  const continueWithGoogle = async () => {
    setBusy(true);
    setError(null);
    const outcome = await signInWithGoogle(client, authRedirectUrl(window.location));
    if (!outcome.ok) {
      setBusy(false);
      setError(outcome.error);
    }
  };

  /** Every switch of view starts clean: no typed email or password, no message. (Closing the dialog unmounts it.) */
  const showForm = (next: AuthMode) => {
    setMode(next);
    setEmail('');
    setPassword('');
    setRole(DEFAULT_ROLE);
    setError(null);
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
    role,
    busy,
    error,
    sentTo,
    resent,
    canResend: error === 'auth.error.emailNotConfirmed',
    errorField: credentialField(error),
    /** Shown while a new password is typed. */
    strength: mode === 'signUp' && password !== '' ? passwordStrength(password) : null,
    setEmail,
    setPassword,
    setRole,
    submit,
    resend,
    continueWithGoogle,
    switchMode,
    backToSignIn,
  };
};
