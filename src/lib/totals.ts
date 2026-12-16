import type { SupabaseClient } from '@supabase/supabase-js';
import type { PersonalRecords } from '../types/stats';
import { parseTotals } from '../utils/totals';

/** The signed-in player's totals and records over every result; null when they can't be read. */
export const fetchTotals = async (client: SupabaseClient): Promise<PersonalRecords | null> => {
  try {
    const { data, error } = await client.rpc('my_totals');
    return error ? null : parseTotals(data);
  } catch {
    return null;
  }
};
