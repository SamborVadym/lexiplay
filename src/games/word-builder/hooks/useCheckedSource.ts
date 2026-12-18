import { useMemo } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import { checkedSource } from '../lib/checked';
import type { CheckedSource } from '../types/checked';

/**
 * Server-checked rounds (the daily challenge, duel turns) for a signed-in player with Supabase; undefined otherwise. A
 * guest (who opened a duel link) plays only duel turns: the daily word stays the plain round for them.
 */
export const useCheckedSource = (): CheckedSource | undefined => {
  const client = useSupabase();
  const status = useAppStore((state) => state.auth.status);
  return useMemo(() => {
    if (!client) return undefined;
    if (status === 'signedIn') return checkedSource(client);
    if (status === 'guest') return { ...checkedSource(client), startDaily: async () => null };
    return undefined;
  }, [client, status]);
};
