import type { SupabaseClient } from '@supabase/supabase-js';
import type { Role } from '../types/role';

/** Writes the signed-in person's role; reports whether it worked. The database accepts only student and teacher. */
export const saveRole = async (client: SupabaseClient, userId: string, role: Role): Promise<boolean> => {
  try {
    const { error } = await client.from('profiles').update({ role }).eq('id', userId);
    return !error;
  } catch {
    return false;
  }
};
