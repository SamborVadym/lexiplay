import type { SupabaseClient } from '@supabase/supabase-js';
import type { AchievementProgress } from '../types/achievements';
import { parseAchievements } from '../utils/achievements';

/** The signed-in player's achievement counts (`my_achievements`); null signed out or when they can't be read. */
export const fetchAchievements = async (client: SupabaseClient): Promise<AchievementProgress | null> => {
  try {
    const { data, error } = await client.rpc('my_achievements');
    return error ? null : parseAchievements(data);
  } catch {
    return null;
  }
};
