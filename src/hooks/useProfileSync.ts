import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';
import { fetchProfile, updateProfile } from '../lib/profiles';
import type { Profile } from '../types/profile';
import type { Settings } from '../types/settings';
import { applyProfileUpdate, profileUpdate, settingsFromProfile } from '../utils/profile';

/** The profile as last read or written, and whose it is (so a different account never sees the old one). */
type Remote = { userId: string; profile: Profile };

/**
 * Keeps the English level and interface language in step with the signed-in person's profile:
 * on sign-in the profile's chosen values replace the local ones, values the profile hasn't got yet are filled from the
 * local settings, and every later change is written to the profile. Signed out, nothing happens.
 */
export const useProfileSync = (
  client: SupabaseClient | null,
  userId: string | null,
  settings: Settings,
  adopt: (values: Partial<Settings>) => void,
): void => {
  /** Set once the profile of `userId` has been read: from then on, changes are written. */
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  /** The profile as last read or written. */
  const remote = useRef<Remote | null>(null);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchProfile(client, userId).then((profile) => {
      if (!current || !profile) return;
      remote.current = { userId, profile };
      adopt(settingsFromProfile(profile));
      setLoadedFor(userId);
    });
    return () => {
      current = false;
    };
  }, [client, userId, adopt]);

  useEffect(() => {
    const known = remote.current;
    if (!client || !userId || loadedFor !== userId || known?.userId !== userId) return;
    const update = profileUpdate(settings, known.profile);
    if (!update) return;
    // Not retried when it fails (offline): the change still applies on this device, and the profile keeps its old value.
    remote.current = { userId, profile: applyProfileUpdate(known.profile, update) };
    void updateProfile(client, userId, update);
  }, [client, userId, loadedFor, settings]);
};
