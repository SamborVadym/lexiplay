import type { SupabaseClient } from '@supabase/supabase-js';
import type { SentenceStats } from '../types/sentenceStats';
import { parseSentenceStats } from '../utils/sentenceStats';

/** The signed-in player's Sentence Builder stats, with days at the browser's UTC offset; null when they can't be read. */
export const fetchSentenceStats = async (client: SupabaseClient, offsetMinutes: number): Promise<SentenceStats | null> => {
  try {
    const { data, error } = await client.rpc('my_sentence_stats', { p_offset_minutes: offsetMinutes });
    return error ? null : parseSentenceStats(data);
  } catch {
    return null;
  }
};
