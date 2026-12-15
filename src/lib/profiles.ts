import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile, ProfileUpdate } from '../types/profile';
import { parseProfile } from '../utils/profile';

/** The signed-in person's profile; null when it can't be read (offline, or the migration hasn't run). */
export const fetchProfile = async (client: SupabaseClient, userId: string): Promise<Profile | null> => {
  try {
    const { data, error } = await client
      .from('profiles')
      .select('english_level, ui_language')
      .eq('id', userId)
      .maybeSingle();
    return error || !data ? null : parseProfile(data);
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
