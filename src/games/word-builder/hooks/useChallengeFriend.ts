import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import { createDuel } from '../lib/duels';
import { duelPath } from '../utils/duel';

/** Whether "Challenge a friend" is offered: signed in, with Supabase. */
export const useCanChallenge = (): boolean => {
  const client = useSupabase();
  const signedIn = useAppStore((state) => state.auth.status === 'signedIn');
  return client !== null && signedIn;
};

/** "Challenge a friend": makes a duel and opens its lobby, where the link is shared (needs a router). */
export const useChallengeFriend = () => {
  const client = useSupabase();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const challenge = async () => {
    if (!client || busy) return;
    setBusy(true);
    setFailed(false);
    const id = await createDuel(client);
    setBusy(false);
    if (id) void navigate(duelPath(id));
    else setFailed(true);
  };

  return { busy, failed, challenge: () => void challenge() };
};
