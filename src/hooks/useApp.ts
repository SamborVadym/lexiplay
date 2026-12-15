import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useState } from 'react';
import { useAuth } from './useAuth';
import { useProfileSync } from './useProfileSync';
import { useSettings } from './useSettings';

type OpenDialog = 'signIn' | 'account' | null;

/** Everything the app shell needs: settings, who is signed in (with the profile kept in step), and which dialog is open. */
export const useApp = (client: SupabaseClient | null) => {
  const { settings, toggleTheme, setLanguage, setLevel, adopt } = useSettings();
  const auth = useAuth(client);
  useProfileSync(client, auth.account?.id ?? null, settings, adopt);

  const [dialog, setDialog] = useState<OpenDialog>(null);
  const openSignIn = useCallback(() => setDialog('signIn'), []);
  const openAccount = useCallback(() => setDialog('account'), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  const { signOut } = auth;
  const signOutAndClose = useCallback(async () => {
    await signOut();
    setDialog(null);
  }, [signOut]);

  // A dialog that no longer fits (signed in or out meanwhile, e.g. in another tab) just isn't shown.
  const shownDialog: OpenDialog =
    (dialog === 'signIn' && auth.status === 'signedOut') || (dialog === 'account' && auth.status === 'signedIn')
      ? dialog
      : null;

  return {
    settings,
    toggleTheme,
    setLanguage,
    setLevel,
    status: auth.status,
    account: auth.account,
    dialog: shownDialog,
    openSignIn,
    openAccount,
    closeDialog,
    signOut: signOutAndClose,
  };
};
