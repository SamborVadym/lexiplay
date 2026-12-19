import { useState, type FormEvent } from 'react';
import { signInAsGuest } from '../lib/auth';
import { setGuestName } from '../lib/guest';
import { useSupabase } from './useSupabase';
import { cleanText } from '../utils/identity';
import type { GuestProblem } from '../types/guest';
import { guestNameError } from '../utils/guest';

/**
 * "Play as a guest" on a duel link: the visitor types a name, gets a guest session (Supabase anonymous sign-in) and
 * the name is saved for the duel. The session change makes the duel page (Word Builder's or Memory Match's) join the duel.
 */
export const useGuestPlay = () => {
  const client = useSupabase();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<GuestProblem | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = cleanText(name);
    const invalid = guestNameError(cleaned);
    if (invalid || !cleaned || !client) {
      setProblem(invalid ?? 'failed');
      return;
    }
    setBusy(true);
    setProblem(null);
    const outcome = await signInAsGuest(client);
    if (outcome === 'ok') {
      await setGuestName(client, cleaned);
      return;
    }
    setBusy(false);
    setProblem(outcome);
  };

  return {
    name,
    busy,
    problem,
    /** The name field is what's wrong (not the connection). */
    nameProblem: problem === 'nameMissing' || problem === 'nameInvalid',
    setName: (value: string) => {
      setName(value);
      setProblem(null);
    },
    submit: (event: FormEvent) => void submit(event),
  };
};
