import type { SupabaseClient } from '@supabase/supabase-js';
import { useState, type FormEvent } from 'react';
import { signInWithGoogle, signInWithPassword, signUpWithPassword } from '../lib/auth';
import type { AuthMode, AuthOutcome } from '../types/auth';
import type { MessageKey } from '../types/i18n';
import { authRedirectUrl } from '../utils/supabaseConfig';

/** The sign-in dialog's form: sign in or create an account with email and password, or go to Google. */
export const useSignIn = (client: SupabaseClient, onSignedIn: () => void) => {
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [notice, setNotice] = useState<MessageKey | null>(null);

  const run = async (attempt: () => Promise<AuthOutcome>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    const outcome = await attempt();
    setBusy(false);
    if (!outcome.ok) setError(outcome.error);
    else if (outcome.notice) setNotice(outcome.notice);
    else onSignedIn();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    void run(() =>
      mode === 'signIn'
        ? signInWithPassword(client, address, password)
        : signUpWithPassword(client, address, password, authRedirectUrl(window.location)),
    );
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
    setNotice(null);
  };

  return { mode, email, password, busy, error, notice, setEmail, setPassword, submit, continueWithGoogle, switchMode };
};
