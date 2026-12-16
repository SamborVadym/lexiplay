import type { SupabaseClient } from '@supabase/supabase-js';
import type { Preferences, ProfileRow, ProfileUpdate } from '../types/profile';
import { parseProfileRow } from '../utils/profile';

/**
 * The signed-in person's whole profile row; null when it can't be read (offline, or the first migration hasn't run).
 * `*` rather than a column list, so a later migration that hasn't been run yet doesn't break reading the rest.
 */
export const fetchProfile = async (client: SupabaseClient, userId: string): Promise<ProfileRow | null> => {
  try {
    const { data, error } = await client.from('profiles').select('*').eq('id', userId).maybeSingle();
    return error || !data ? null : parseProfileRow(data);
  } catch {
    return null;
  }
};

/** Writes the changed columns; reports whether it worked. */
export const updateProfile = async (client: SupabaseClient, userId: string, update: ProfileUpdate): Promise<boolean> => {
  try {
    const { error } = await client.from('profiles').update(update).eq('id', userId);
    return !error;
  } catch {
    return false;
  }
};

/** Writes the whole preferences object (the database keeps it under 4 KB); reports whether it worked. */
export const savePreferences = async (client: SupabaseClient, userId: string, preferences: Preferences): Promise<boolean> => {
  try {
    const { error } = await client.from('profiles').update({ preferences }).eq('id', userId);
    return !error;
  } catch {
    return false;
  }
};

/** Shows or hides the person on leaderboards; reports whether it worked. */
export const saveShowOnLeaderboards = async (client: SupabaseClient, userId: string, show: boolean): Promise<boolean> => {
  try {
    const { error } = await client.from('profiles').update({ show_on_leaderboards: show }).eq('id', userId);
    return !error;
  } catch {
    return false;
  }
};
