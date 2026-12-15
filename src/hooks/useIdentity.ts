import { useState, type FormEvent } from 'react';
import { saveIdentity } from '../lib/identity';
import { useAppStore } from '../store/appStore';
import type { MessageKey } from '../types/i18n';
import type { Identity } from '../types/profile';
import { cleanText, getPublicName, identityError } from '../utils/identity';
import { useSupabase } from './useSupabase';

type Fields = { firstName: string; lastName: string; nickname: string };

const SAVE_ERRORS: Readonly<Record<'taken' | 'invalid' | 'failed', MessageKey>> = {
  taken: 'identity.error.taken',
  invalid: 'identity.error.invalid',
  failed: 'identity.error.failed',
};

const toFields = ({ firstName, lastName, nickname }: Identity): Fields => ({
  firstName: firstName ?? '',
  lastName: lastName ?? '',
  nickname: nickname ?? '',
});

const fromFields = (fields: Fields): Identity => ({
  firstName: cleanText(fields.firstName),
  lastName: cleanText(fields.lastName),
  nickname: cleanText(fields.nickname),
});

/** The signed-in person's name and nickname as saved (all null until the profile is loaded). */
export const useSavedIdentity = (): Identity => useAppStore((state) => state.profile.identity);

/** What to show for the signed-in person: the public name (nickname, else first name), else the email. */
export const useDisplayName = (): string => {
  const identity = useSavedIdentity();
  const email = useAppStore((state) => state.auth.account?.email ?? '');
  return getPublicName(identity) ?? email;
};

/** The name and nickname form, starting from the saved values; saving updates the store. */
export const useIdentityForm = () => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const setIdentity = useAppStore((state) => state.setIdentity);
  const saved = useSavedIdentity();
  const [fields, setFields] = useState<Fields>(() => toFields(saved));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  /** The field the error is about, if it is about one. */
  const [errorField, setErrorField] = useState<keyof Fields | null>(null);
  const [done, setDone] = useState(false);

  const change = (field: keyof Fields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    setDone(false);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!client || !userId) return;
    const next = fromFields(fields);
    const problem = identityError(next);
    setError(problem?.key ?? null);
    setErrorField(problem?.field ?? null);
    setDone(false);
    if (problem) return;
    setBusy(true);
    const result = await saveIdentity(client, userId, next);
    setBusy(false);
    if (result !== 'saved') {
      setError(SAVE_ERRORS[result]);
      setErrorField(result === 'taken' ? 'nickname' : null);
      return;
    }
    setIdentity(userId, next);
    setFields(toFields(next));
    setDone(true);
  };

  return {
    /** What others will see once the form is saved (a preview while typing). */
    previewName: getPublicName(fromFields(fields)),
    fields,
    busy,
    error,
    errorField,
    saved: done,
    change,
    save: (event: FormEvent) => void save(event),
  };
};
