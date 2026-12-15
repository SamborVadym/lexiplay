import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent } from 'react';
import { fetchIdentity, saveIdentity } from '../lib/identity';
import type { MessageKey } from '../types/i18n';
import type { Identity } from '../types/profile';
import { cleanText, getPublicName, identityError } from '../utils/identity';

type Fields = { firstName: string; lastName: string; nickname: string };
type Known = { userId: string; identity: Identity };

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

/** Name and nickname: the saved values (for the header and the public name) and the form that edits them. */
export const useIdentity = (client: SupabaseClient | null, userId: string | null) => {
  const [known, setKnown] = useState<Known | null>(null);
  const [fields, setFields] = useState<Fields>(toFields({ firstName: null, lastName: null, nickname: null }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchIdentity(client, userId).then((identity) => {
      if (!current) return;
      setKnown({ userId, identity });
      setFields(toFields(identity));
    });
    return () => {
      current = false;
    };
  }, [client, userId]);

  const identity = known !== null && known.userId === userId ? known.identity : null;

  const change = (field: keyof Fields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    setSaved(false);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!client || !userId) return;
    const next = fromFields(fields);
    const problem = identityError(next);
    setError(problem);
    setSaved(false);
    if (problem) return;
    setBusy(true);
    const result = await saveIdentity(client, userId, next);
    setBusy(false);
    if (result !== 'saved') {
      setError(SAVE_ERRORS[result]);
      return;
    }
    setKnown({ userId, identity: next });
    setFields(toFields(next));
    setSaved(true);
  };

  return {
    identity,
    /** What others will see once the form is saved (a preview while typing). */
    previewName: getPublicName(fromFields(fields)),
    fields,
    busy,
    error,
    saved,
    change,
    save: (event: FormEvent) => void save(event),
  };
};
