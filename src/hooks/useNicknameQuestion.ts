import { useState, type FormEvent } from 'react';
import { useLocation } from 'react-router';
import { saveIdentity } from '../lib/identity';
import { useAppStore } from '../store/appStore';
import type { MessageKey } from '../types/i18n';
import { cleanText, requiredNicknameError } from '../utils/identity';
import { useSupabase } from './useSupabase';

const SAVE_ERRORS: Readonly<Record<'taken' | 'invalid' | 'failed', MessageKey>> = {
  taken: 'identity.error.taken',
  invalid: 'identity.error.invalid',
  failed: 'identity.error.failed',
};

/**
 * True for a signed-in account whose profile has no nickname, once the role question (if any) is answered and no other
 * dialog is open. "Later" hides it for this tab. Not on the profile page, which has its own nickname field.
 */
export const useNicknameQuestionOpen = (): boolean => {
  const onProfile = useLocation().pathname === '/profile';
  const missing = useAppStore(
    (state) =>
      state.auth.status === 'signedIn' &&
      state.profile.loaded &&
      state.profile.askNickname &&
      state.profile.role !== null &&
      state.dialog === null,
  );
  return missing && !onProfile;
};

/** The one-time "pick a nickname" form: saving keeps the names as they are and updates the store. */
export const useNicknameQuestion = () => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const identity = useAppStore((state) => state.profile.identity);
  const setIdentity = useAppStore((state) => state.setIdentity);
  const postpone = useAppStore((state) => state.postponeNickname);
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!client || !userId) return;
    const next = cleanText(nickname);
    const problem = requiredNicknameError(next);
    setError(problem);
    if (problem) return;
    setBusy(true);
    const result = await saveIdentity(client, userId, { ...identity, nickname: next });
    setBusy(false);
    if (result === 'saved') setIdentity(userId, { ...identity, nickname: next });
    else setError(SAVE_ERRORS[result]);
  };

  return {
    nickname,
    busy,
    error,
    change: (value: string) => setNickname(value),
    save: (event: FormEvent) => void save(event),
    later: postpone,
  };
};
