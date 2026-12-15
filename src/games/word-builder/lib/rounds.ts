import type { SupabaseClient } from '@supabase/supabase-js';
import type { RoundReply } from '../types/round';
import { parseRoundReply } from '../utils/round';

/**
 * Asks the database for a round: a random one, or the day's (`day`, YYYY-MM-DD). `known` lists the big words the
 * browser already has, so their answers aren't sent again. Null when there is no answer (offline, no words yet).
 */
export const fetchRound = async (client: SupabaseClient, known: readonly string[], day?: string): Promise<RoundReply | null> => {
  try {
    const { data, error } = day
      ? await client.rpc('daily_round', { p_day: day, p_known: known })
      : await client.rpc('random_round', { p_known: known });
    return error ? null : parseRoundReply(data);
  } catch {
    return null;
  }
};
