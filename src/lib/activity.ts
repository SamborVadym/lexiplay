import type { SupabaseClient } from '@supabase/supabase-js';
import type { DayCounts } from '../utils/activity';
import { parseActivityCounts } from '../utils/activityCounts';

/**
 * The signed-in player's results per local day over the last 400 days, counted by the database (the app only holds the
 * latest 500 rounds and tests). Null when they can't be read.
 */
export const fetchActivity = async (client: SupabaseClient, timeZone: string): Promise<DayCounts | null> => {
  try {
    const { data, error } = await client.rpc('my_activity', { p_tz: timeZone });
    return error ? null : parseActivityCounts(data);
  } catch {
    return null;
  }
};
