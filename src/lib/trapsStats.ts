import type { SupabaseClient } from '@supabase/supabase-js';
import type { TrapsStats } from '../types/trapsStats';
import { parseTrapsStats } from '../utils/trapsStats';

/** The signed-in player's streak-game stats (English Traps by default, `my_grammar_stats` for the quiz); null when they can't be read. */
export const fetchTrapsStats = async (client: SupabaseClient, rpc = 'my_traps_stats'): Promise<TrapsStats | null> => {
  try {
    const { data, error } = await client.rpc(rpc);
    return error ? null : parseTrapsStats(data);
  } catch {
    return null;
  }
};
