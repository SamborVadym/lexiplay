import type { SupabaseClient } from '@supabase/supabase-js';
import type { DuelQuery, DuelRecord } from '../types/duelRecord';
import { parseDuelRecord } from '../utils/duelRecord';

/** One page of the signed-in player's duels with their totals; null when it can't be read. */
export const fetchMyDuels = async (client: SupabaseClient, { filter, limit, offset }: DuelQuery): Promise<DuelRecord | null> => {
  try {
    const { data, error } = await client.rpc('my_duels', { p_filter: filter, p_limit: limit, p_offset: offset });
    return error ? null : parseDuelRecord(data);
  } catch {
    return null;
  }
};
