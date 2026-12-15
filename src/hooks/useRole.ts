import { useState } from 'react';
import { saveRole } from '../lib/roles';
import { useAppStore } from '../store/appStore';
import type { Role } from '../types/role';
import { effectiveRole } from '../utils/role';
import { useSupabase } from './useSupabase';

/** What the app goes by for the signed-in person: their role, or the default when none is chosen (or signed out). */
export const useRole = (): Role => useAppStore((state) => effectiveRole(state.profile.role));

/** True once, for an account from before roles: signed in, profile read, no role chosen yet. */
export const useRoleQuestion = (): boolean =>
  useAppStore(
    (state) => state.auth.status === 'signedIn' && state.profile.loaded && state.profile.role === null && state.dialog === null,
  );

/** Choosing the role (profile page, or the one-time question): saved to the account, then shown everywhere. */
export const useRoleChoice = () => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const setRole = useAppStore((state) => state.setRole);
  const role = useRole();
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'failed'>('idle');

  const choose = async (next: Role) => {
    if (!client || !userId) return;
    setState('busy');
    const ok = await saveRole(client, userId, next);
    if (ok) setRole(userId, next);
    setState(ok ? 'saved' : 'failed');
  };

  return { role, busy: state === 'busy', saved: state === 'saved', failed: state === 'failed', choose };
};
