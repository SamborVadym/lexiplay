import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect } from 'react';
import { recordResult, sendPending } from '../lib/resultQueue';
import { useAppStore } from '../store/appStore';
import type { PendingResult } from '../types/results';
import { useSupabase } from './useSupabase';

/**
 * Sends results that waited in the browser (played signed out, or offline) once someone is signed in, and again
 * whenever the connection comes back. Used once, by the app.
 */
export const usePendingResultsSync = (client: SupabaseClient | null): void => {
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  useEffect(() => {
    if (!client || !userId) return undefined;
    const send = () => void sendPending(client);
    send();
    window.addEventListener('online', send);
    return () => window.removeEventListener('online', send);
  }, [client, userId]);
};

/** For games: stores a finished round or test (in the account when signed in, else in the browser until sign-in). */
export const useRecordResult = (): ((item: PendingResult) => Promise<void>) => {
  const client = useSupabase();
  const signedIn = useAppStore((state) => state.auth.status === 'signedIn');
  return useCallback((item: PendingResult) => recordResult(client, signedIn, item), [client, signedIn]);
};
