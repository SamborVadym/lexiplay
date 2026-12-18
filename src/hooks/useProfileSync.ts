import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useRef } from 'react';
import { fetchProfile, updateProfile } from '../lib/profiles';
import { NO_IDENTITY, useAppStore } from '../store/appStore';
import type { Profile } from '../types/profile';
import { DEFAULT_ROLE } from '../utils/role';
import { applyProfileUpdate, profileUpdate, settingsFromProfile } from '../utils/profile';

/** The settings part of the profile as last read or written, and whose it is. */
type Remote = { userId: string; profile: Profile };

/**
 * Loads the signed-in person's profile into the store and keeps the English level and interface language in step:
 * on sign-in the profile's chosen values replace the local ones, values the profile hasn't got yet are filled from the
 * local settings, and every later change is written to the profile (its result goes to `profile.saved`).
 * Supabase is the source of truth while signed in; signed out, nothing happens. Used once, by the app.
 */
export const useProfileSync = (client: SupabaseClient | null): void => {
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const settings = useAppStore((state) => state.settings);
  const loaded = useAppStore((state) => state.profile.loaded && state.profile.userId === userId);
  const adoptSettings = useAppStore((state) => state.adoptSettings);
  const setProfile = useAppStore((state) => state.setProfile);
  const setSaved = useAppStore((state) => state.setSaved);
  const remote = useRef<Remote | null>(null);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchProfile(client, userId).then((row) => {
      if (!current) return;
      // Unreadable (offline): the page still opens, with empty values, and nothing is written back.
      if (!row) {
        setProfile(userId, { avatarPath: null, identity: NO_IDENTITY, role: DEFAULT_ROLE });
        return;
      }
      remote.current = { userId, profile: row.settings };
      adoptSettings(settingsFromProfile(row.settings));
      setProfile(userId, {
        avatarPath: row.avatarPath,
        identity: row.identity,
        role: row.role,
        preferences: row.preferences,
        showOnLeaderboards: row.showOnLeaderboards,
        askNickname: row.identity.nickname === null,
      });
    });
    return () => {
      current = false;
    };
  }, [client, userId, adoptSettings, setProfile]);

  useEffect(() => {
    const known = remote.current;
    if (!client || !userId || !loaded || known?.userId !== userId) return;
    const update = profileUpdate(settings, known.profile);
    if (!update) return;
    // Not retried when it fails (offline): the change still applies on this device, and the profile keeps its old value.
    remote.current = { userId, profile: applyProfileUpdate(known.profile, update) };
    void updateProfile(client, userId, update).then((ok) => setSaved(ok ? 'saved' : 'failed'));
  }, [client, userId, loaded, settings, setSaved]);
};
