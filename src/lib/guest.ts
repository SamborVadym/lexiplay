import type { SupabaseClient } from '@supabase/supabase-js';

/** Saves a guest's name for their duels (`set_guest_name`, the first-name rule); whether it was taken. */
export const setGuestName = async (client: SupabaseClient, name: string): Promise<boolean> => {
  try {
    const { error } = await client.rpc('set_guest_name', { p_name: name });
    return !error;
  } catch {
    return false;
  }
};
