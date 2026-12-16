import type { SupabaseClient } from '@supabase/supabase-js';
import type { Collection } from '../types/collection';
import { parseCollection } from '../utils/collection';

/** The signed-in player's collection; null when it can't be read. */
export const fetchCollection = async (client: SupabaseClient): Promise<Collection | null> => {
  try {
    const { data, error } = await client.rpc('my_collection');
    return error ? null : parseCollection(data);
  } catch {
    return null;
  }
};
