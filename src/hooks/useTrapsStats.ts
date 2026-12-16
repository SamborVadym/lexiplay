import { useEffect, useState } from 'react';
import { fetchTrapsStats } from '../lib/trapsStats';
import { useAppStore } from '../store/appStore';
import type { TrapsStats } from '../types/trapsStats';
import { useSupabase } from './useSupabase';

/** The signed-in player's English Traps stats for the profile; null until read, or when they can't be. */
export const useTrapsStats = (): TrapsStats | null => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const [loaded, setLoaded] = useState<{ userId: string; stats: TrapsStats | null } | null>(null);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchTrapsStats(client).then((stats) => {
      if (current) setLoaded({ userId, stats });
    });
    return () => {
      current = false;
    };
  }, [client, userId]);

  return loaded && loaded.userId === userId ? loaded.stats : null;
};
