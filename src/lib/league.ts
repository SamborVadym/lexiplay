import type { SupabaseClient } from '@supabase/supabase-js';
import type { MyLeague } from '../types/league';
import { parseMyLeague } from '../utils/league';

/** The signed-in player's league this week (joining it when they have points); null when it can't be read. */
export const fetchMyLeague = async (client: SupabaseClient): Promise<MyLeague | null> => {
  try {
    const { data, error } = await client.rpc('my_league');
    return error ? null : parseMyLeague(data);
  } catch {
    return null;
  }
};
