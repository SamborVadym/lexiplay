import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useRef } from 'react';
import { savePreferences } from '../lib/profiles';
import { useAppStore } from '../store/appStore';
import { useSupabase } from './useSupabase';

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * Keeps one setting in the account's preferences (under `key`) while signed in. On sign-in a saved value replaces the
 * local one (`apply`); a missing or unusable one is filled from the local value; every later change is written. Signed
 * out, or before the `preferences` column exists, nothing happens and the setting stays in the tab as before.
 */
export const usePreference = <T,>(key: string, value: T, isValid: (raw: unknown) => raw is T, apply: (saved: T) => void): void =>
  usePreferenceWith(useSupabase(), key, value, isValid, apply);

/**
 * The same with the client given: for `useApp`, which runs in `App` above the `SupabaseContext` it provides (so
 * `useSupabase()` would give null there, and the theme would never follow the account).
 */
export const usePreferenceWith = <T,>(
  client: SupabaseClient | null,
  key: string,
  value: T,
  isValid: (raw: unknown) => raw is T,
  apply: (saved: T) => void,
): void => {
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const preferences = useAppStore((state) =>
    state.profile.loaded && state.profile.userId === userId ? state.profile.preferences : null,
  );
  const setPreferences = useAppStore((state) => state.setPreferences);
  // The callbacks may be new on every render; only their latest version matters.
  const latest = useRef({ isValid, apply });
  useEffect(() => {
    latest.current = { isValid, apply };
  });
  /** Whose saved value was already taken over: only once per sign-in. */
  const adopted = useRef<string | null>(null);

  useEffect(() => {
    if (!client || !userId || preferences === null) return;
    const saved = preferences[key];
    const usable = latest.current.isValid(saved);
    if (adopted.current !== userId) {
      adopted.current = userId;
      if (usable) {
        if (!same(saved, value)) latest.current.apply(saved);
        return;
      }
    }
    if (usable && same(saved, value)) return;
    // From the store's latest value, not this render's: another setting may have been written in the same commit.
    const latestSaved = useAppStore.getState().profile.preferences ?? preferences;
    const next = { ...latestSaved, [key]: value };
    setPreferences(userId, next);
    // Not retried when it fails (offline): the change still applies here, and the account keeps its old value.
    void savePreferences(client, userId, next);
  }, [client, userId, preferences, key, value, setPreferences]);
};
