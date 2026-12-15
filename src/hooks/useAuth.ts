import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { signOut as endSession, toAccount } from '../lib/auth';
import type { Account, AuthStatus } from '../types/auth';

type State = { status: AuthStatus; account: Account | null };

/**
 * Who is signed in. Supabase reports the stored session right after subscribing (INITIAL_SESSION), then every change:
 * sign-in in this tab, back from Google or an email link, token refresh, sign-out. Without a client: always signed out.
 */
export const useAuth = (client: SupabaseClient | null) => {
  const [state, setState] = useState<State>({ status: client ? 'loading' : 'signedOut', account: null });

  useEffect(() => {
    if (!client) return undefined;
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      const account = toAccount(session?.user);
      const status: AuthStatus = account ? 'signedIn' : 'signedOut';
      // A token refresh brings a new user object for the same person: keep the old state so nothing re-renders.
      setState((current) =>
        current.status === status && current.account?.id === account?.id && current.account?.email === account?.email
          ? current
          : { status, account },
      );
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  const signOut = useCallback(async () => {
    if (client) await endSession(client);
  }, [client]);

  return { ...state, signOut };
};
