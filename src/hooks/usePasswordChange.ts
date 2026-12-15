import type { SupabaseClient } from '@supabase/supabase-js';
import { useState, type FormEvent } from 'react';
import { changePassword } from '../lib/auth';
import type { MessageKey } from '../types/i18n';
import { credentialField, newPasswordError, passwordStrength } from '../utils/credentials';

/** The "change password" form: new password twice; the fields are emptied once it is saved. */
export const usePasswordChange = (client: SupabaseClient) => {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setDone(false);
    const problem = newPasswordError(password) ?? (password === repeat ? null : 'auth.error.passwordMismatch');
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const outcome = await changePassword(client, password);
    setBusy(false);
    if (!outcome.ok) {
      setError(outcome.error);
      return;
    }
    setPassword('');
    setRepeat('');
    setDone(true);
  };

  return {
    password,
    repeat,
    busy,
    error,
    /** The mismatch is about the second field; the other password errors about the first. */
    errorField: error === 'auth.error.passwordMismatch' ? ('repeat' as const) : credentialField(error),
    strength: password === '' ? null : passwordStrength(password),
    done,
    setPassword,
    setRepeat,
    submit: (event: FormEvent) => void submit(event),
  };
};
