import { useEffect, useState } from 'react';
import { avatarUrl } from '../lib/avatars';
import { fetchMyLeague } from '../lib/league';
import { useAppStore } from '../store/appStore';
import type { MyLeague } from '../types/league';
import { useSupabase } from './useSupabase';

/** The signed-in player's weekly league; null until it is read, when signed out, or when it can't be read. */
export const useMyLeague = () => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const [loaded, setLoaded] = useState<{ userId: string; league: MyLeague | null } | null>(null);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchMyLeague(client).then((league) => {
      if (current) setLoaded({ userId, league });
    });
    return () => {
      current = false;
    };
  }, [client, userId]);

  return {
    league: loaded && loaded.userId === userId ? loaded.league : null,
    avatarOf: (path: string | null) => (client && path ? avatarUrl(client, path) : null),
  };
};
