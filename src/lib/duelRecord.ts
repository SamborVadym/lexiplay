import type { SupabaseClient } from '@supabase/supabase-js';
import type { DuelRecord } from '../types/duelRecord';
import { parseDuelRecord } from '../utils/duelRecord';

/** The signed-in player's duel record; null when it can't be read. */
export const fetchDuelRecord = async (client: SupabaseClient): Promise<DuelRecord | null> => {
  try {
    const { data, error } = await client.rpc('my_duel_record');
    return error ? null : parseDuelRecord(data);
  } catch {
    return null;
  }
};
