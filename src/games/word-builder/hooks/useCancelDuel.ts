import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useSupabase } from '../../../hooks/useSupabase';
import { cancelDuel } from '../lib/duels';

/** "Cancel duel": asks once more, then removes the duel and goes back to the game. */
export const useCancelDuel = (id: string) => {
  const client = useSupabase();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const confirm = async () => {
    if (!client || busy) return;
    setBusy(true);
    setFailed(false);
    const done = await cancelDuel(client, id);
    setBusy(false);
    if (done) void navigate('/word-builder');
    else setFailed(true);
  };

  return {
    confirming,
    busy,
    failed,
    ask: () => setConfirming(true),
    keep: () => setConfirming(false),
    confirm: () => void confirm(),
  };
};
