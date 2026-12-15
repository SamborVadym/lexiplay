import type { SupabaseClient } from '@supabase/supabase-js';
import { useState, type FormEvent } from 'react';
import { resendConfirmation, signInWithGoogle, signInWithPassword, signUpWithPassword } from '../lib/auth';
import type { AuthMode, AuthOutcome } from '../types/auth';
import type { MessageKey } from '../types/i18n';
import { authRedirectUrl } from '../utils/supabaseConfig';

/**
 * The sign-in dialog: sign in or create an account with email and password, or go to Google. After creating an account
 * (or signing in before confirming the email) it switches to a "check your email" view that can send the link again.
 */
export const useSignIn = (client: SupabaseClient, onSignedIn: () => void) => {
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  /** The address the confirmation link went to; set = show the "check your email" view. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  const run = async (address: string, attempt: () => Promise<AuthOutcome>) => {
    setBusy(true);
    setError(null);
    const outcome = await attempt();
    setBusy(false);
    if (!outcome.ok) setError(outcome.error);
    else if (outcome.awaitingEmail) setSentTo(address);
    else onSignedIn();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    void run(address, () =>
      mode === 'signIn'
        ? signInWithPassword(client, address, password)
        : signUpWithPassword(client, address, password, authRedirectUrl(window.location)),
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
    setSentTo(address);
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

  const switchMode = () => {
    setMode((current) => (current === 'signIn' ? 'signUp' : 'signIn'));
    setError(null);
  };

  /** From the "check your email" view back to the sign-in form, with the address already filled in. */
  const backToSignIn = () => {
    setSentTo(null);
    setResent(false);
    setError(null);
    setPassword('');
    setMode('signIn');
  };

  return {
    mode,
    email,
    password,
    busy,
    error,
    sentTo,
    resent,
    canResend: error === 'auth.error.emailNotConfirmed',
    setEmail,
    setPassword,
    submit,
    resend,
    continueWithGoogle,
    switchMode,
    backToSignIn,
  };
};
