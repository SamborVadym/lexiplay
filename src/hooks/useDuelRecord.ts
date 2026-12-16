import { useEffect, useState } from 'react';
import { avatarUrl } from '../lib/avatars';
import { fetchDuelRecord } from '../lib/duelRecord';
import { useAppStore } from '../store/appStore';
import type { DuelRecord } from '../types/duelRecord';
import { useSupabase } from './useSupabase';

/** The signed-in player's duel record for the profile; null until it is read, or when it can't be. */
export const useDuelRecord = () => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const [loaded, setLoaded] = useState<{ userId: string; record: DuelRecord | null } | null>(null);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchDuelRecord(client).then((record) => {
      if (current) setLoaded({ userId, record });
    });
    return () => {
      current = false;
    };
  }, [client, userId]);

  return {
    record: loaded && loaded.userId === userId ? loaded.record : null,
    avatarOf: (path: string | null) => (client && path ? avatarUrl(client, path) : null),
  };
};
