import type { SupabaseClient } from '@supabase/supabase-js';
import type { TrapsStats } from '../types/trapsStats';
import { parseTrapsStats } from '../utils/trapsStats';

/** The signed-in player's English Traps stats; null when they can't be read. */
export const fetchTrapsStats = async (client: SupabaseClient): Promise<TrapsStats | null> => {
  try {
    const { data, error } = await client.rpc('my_traps_stats');
    return error ? null : parseTrapsStats(data);
  } catch {
    return null;
  }
};
