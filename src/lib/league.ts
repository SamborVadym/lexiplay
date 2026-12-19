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

/** Marks how a finished week ended as seen, so its results dialog doesn't show again. Failing quietly only shows it again later. */
export const seeLeagueResult = async (client: SupabaseClient, week: string): Promise<void> => {
  try {
    await client.rpc('see_league_result', { p_week: week });
  } catch {
    // The dialog shows again next time; nothing else depends on it.
  }
};
