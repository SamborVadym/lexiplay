import { useMemo } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import { checkedSource } from '../lib/checked';
import type { CheckedSource } from '../types/checked';

/** Server-checked rounds (the daily challenge) for a signed-in player with Supabase; undefined otherwise. */
export const useCheckedSource = (): CheckedSource | undefined => {
  const client = useSupabase();
  const signedIn = useAppStore((state) => state.auth.status === 'signedIn');
  return useMemo(() => (client && signedIn ? checkedSource(client) : undefined), [client, signedIn]);
};
