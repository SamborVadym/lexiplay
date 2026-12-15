import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useState } from 'react';
import type { AuthLanding } from '../types/auth';
import { useAuth } from './useAuth';
import { useAvatar } from './useAvatar';
import { useIdentity } from './useIdentity';
import { useProfileSync } from './useProfileSync';
import { useSettings } from './useSettings';

type OpenDialog = 'signIn' | 'landing' | null;

/**
 * Everything the app shell needs: settings, who is signed in (with the profile kept in step), the photo, and which
 * dialog is open. `landing`: what an emailed link that brought the visitor here said; its message opens first.
 */
export const useApp = (client: SupabaseClient | null, landing: AuthLanding | null = null) => {
  const { settings, toggleTheme, setLanguage, setLevel, adopt } = useSettings();
  const auth = useAuth(client);
  const saved = useProfileSync(client, auth.account?.id ?? null, settings, adopt);
  const avatar = useAvatar(client, auth.account?.id ?? null);
  const identity = useIdentity(client, auth.account?.id ?? null);

  const [dialog, setDialog] = useState<OpenDialog>(landing ? 'landing' : null);
  const openSignIn = useCallback(() => setDialog('signIn'), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  const { signOut } = auth;
  const signOutAndClose = useCallback(async () => {
    await signOut();
    setDialog(null);
  }, [signOut]);

  // A dialog that no longer fits (signed in or out meanwhile, e.g. in another tab) just isn't shown.
  const shownDialog: OpenDialog =
    (dialog === 'signIn' && auth.status === 'signedOut') ||
    // "Email confirmed" only once the session from the link has really arrived.
    (dialog === 'landing' && (landing !== 'confirmed' || auth.status === 'signedIn'))
      ? dialog
      : null;

  return {
    settings,
    toggleTheme,
    setLanguage,
    setLevel,
    status: auth.status,
    account: auth.account,
    avatar,
    identity,
    saved,
    dialog: shownDialog,
    landing,
    openSignIn,
    closeDialog,
    signOut: signOutAndClose,
  };
};
