import type { SupabaseClient } from '@supabase/supabase-js';
import { useCallback, useEffect } from 'react';
import { useAppStore, type OpenDialog } from '../store/appStore';
import type { AuthLanding } from '../types/auth';
import { useAuthSync, useHomeOnSignOut } from './useAuth';
import { useProfileSync } from './useProfileSync';
import { usePendingResultsSync } from './useResults';
import { useRoleQuestion } from './useRole';
import { useApplySettings, useSettings } from './useSettings';

/**
 * Runs the app-wide syncing once (settings onto the page, sign-in state, profile) and gives the shell what it renders:
 * settings and which dialog is open. `landing`: what an emailed link that brought the visitor here said; its message
 * opens first.
 */
export const useApp = (client: SupabaseClient | null, landing: AuthLanding | null = null) => {
  useApplySettings();
  useAuthSync(client);
  useHomeOnSignOut();
  useProfileSync(client);
  usePendingResultsSync(client);
  const { settings, toggleTheme, setLanguage } = useSettings();
  const status = useAppStore((state) => state.auth.status);
  const dialog = useAppStore((state) => state.dialog);
  const storedLanding = useAppStore((state) => state.landing);
  const setLanding = useAppStore((state) => state.setLanding);
  const openDialog = useAppStore((state) => state.openDialog);
  const askRole = useRoleQuestion();

  useEffect(() => setLanding(landing), [landing, setLanding]);

  const openSignIn = useCallback(() => openDialog('signIn'), [openDialog]);
  const closeDialog = useCallback(() => openDialog(null), [openDialog]);

  // A dialog that no longer fits (signed in or out meanwhile, e.g. in another tab) just isn't shown.
  const shownDialog: OpenDialog =
    (dialog === 'signIn' && status === 'signedOut') ||
    // "Email confirmed" only once the session from the link has really arrived.
    (dialog === 'landing' && (storedLanding !== 'confirmed' || status === 'signedIn'))
      ? dialog
      : null;

  return { settings, toggleTheme, setLanguage, dialog: shownDialog, landing: storedLanding, askRole, openSignIn, closeDialog };
};
