import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect } from 'react';
import { syncAccount } from '../lib/accountSync';
import { recordResult } from '../lib/resultQueue';
import { useAppStore } from '../store/appStore';
import type { PendingResult } from '../types/results';
import { useSupabase } from './useSupabase';

/**
 * Once someone is signed in, and again whenever the connection comes back: sends the results that waited in the
 * browser (played signed out, or offline), then reads the person's rounds into the store. Used once, by the app.
 */
export const usePendingResultsSync = (client: SupabaseClient | null): void => {
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const setRounds = useAppStore((state) => state.setRounds);
  const setTests = useAppStore((state) => state.setTests);
  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    const sync = async () => {
      const { rounds, tests } = await syncAccount(client);
      // Signed out or switched account meanwhile: these results are someone else's now.
      if (!current || useAppStore.getState().auth.account?.id !== userId) return;
      if (rounds) setRounds(rounds);
      if (tests) setTests(tests);
    };
    void sync();
    const onOnline = () => void sync();
    window.addEventListener('online', onOnline);
    return () => {
      current = false;
      window.removeEventListener('online', onOnline);
    };
  }, [client, userId, setRounds, setTests]);
};

/**
 * For games: stores a finished round or test (in the account when signed in, else in the browser until sign-in).
 * A result played signed in also goes into the store at once, so the stats show it straight away.
 */
export const useRecordResult = (): ((item: PendingResult) => Promise<void>) => {
  const client = useSupabase();
  const signedIn = useAppStore((state) => state.auth.status === 'signedIn');
  const addRound = useAppStore((state) => state.addRound);
  const addTest = useAppStore((state) => state.addTest);
  return useCallback(
    (item: PendingResult) => {
      if (signedIn && item.kind === 'word-builder') addRound(item.result);
      if (signedIn && item.kind === 'typing-test') addTest(item.result);
      return recordResult(client, signedIn, item);
    },
    [client, signedIn, addRound, addTest],
  );
};
