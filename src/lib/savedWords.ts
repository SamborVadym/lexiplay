import type { SupabaseClient } from '@supabase/supabase-js';

const TABLE = 'saved_words';

/** The signed-in person's saved words, newest first; null when they can't be read. */
export const fetchSavedWords = async (client: SupabaseClient): Promise<string[] | null> => {
  try {
    const { data, error } = await client.from(TABLE).select('word').order('saved_at', { ascending: false });
    if (error || !Array.isArray(data)) return null;
    return data.flatMap((row: unknown) =>
      typeof row === 'object' && row !== null && typeof (row as Record<string, unknown>)['word'] === 'string'
        ? [(row as Record<string, string>)['word'] as string]
        : [],
    );
  } catch {
    return null;
  }
};

/** Adds words to the account; ones already saved are skipped. Reports whether it worked. */
export const addSavedWords = async (client: SupabaseClient, words: readonly string[]): Promise<boolean> => {
  if (words.length === 0) return true;
  try {
    const { error } = await client
      .from(TABLE)
      .upsert(
        words.map((word) => ({ word })),
        { onConflict: 'user_id,word', ignoreDuplicates: true },
      );
    return !error;
  } catch {
    return false;
  }
};

export const removeSavedWord = async (client: SupabaseClient, word: string): Promise<boolean> => {
  try {
    const { error } = await client.from(TABLE).delete().eq('word', word);
    return !error;
  } catch {
    return false;
  }
};
