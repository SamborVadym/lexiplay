import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useSupabase } from '../../../hooks/useSupabase';
import { rematchDuel } from '../lib/duels';
import type { DuelView } from '../types/duel';
import { duelPath } from '../utils/duel';

/** "Rematch": opens the duel's rematch, making it first when nobody has asked yet. */
export const useRematch = (duel: DuelView) => {
  const client = useSupabase();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const rematch = async () => {
    if (duel.rematch) {
      void navigate(duelPath(duel.rematch));
      return;
    }
    if (!client) return;
    setPending(true);
    setFailed(false);
    const id = await rematchDuel(client, duel.id);
    setPending(false);
    if (id) void navigate(duelPath(id));
    else setFailed(true);
  };

  return { pending, failed, exists: duel.rematch !== null, rematch: () => void rematch() };
};
