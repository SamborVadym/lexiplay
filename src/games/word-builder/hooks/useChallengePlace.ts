import { useEffect, useState } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { fetchDailyBoard } from '../../../lib/dailyBoard';
import type { ChallengeOutcome, ChallengePlace } from '../types/checked';

/** The player's place on the day's board after a counted daily challenge attempt; null until known, or for practice. */
export const useChallengePlace = (challenge: ChallengeOutcome | null): ChallengePlace | null => {
  const client = useSupabase();
  const day = challenge?.counted ? challenge.day : null;
  const [found, setFound] = useState<{ day: string; place: ChallengePlace } | null>(null);

  useEffect(() => {
    if (!client || !day) return undefined;
    let current = true;
    void fetchDailyBoard(client, 1, day).then((board) => {
      if (current && board?.me) setFound({ day, place: { place: board.me.place, total: board.total } });
    });
    return () => {
      current = false;
    };
  }, [client, day]);

  return found && found.day === day ? found.place : null;
};
