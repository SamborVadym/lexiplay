import type { SupabaseClient } from '@supabase/supabase-js';

/** True when the word is an extra word: a real word that fits inside some big word but is not in the game's own list. */
export type ExtraWordLookup = (word: string) => Promise<boolean>;

export const noExtraWords: ExtraWordLookup = () => Promise.resolve(false);

/** Answers already asked of the database in this tab. */
const asked = new Map<string, boolean>();

/** Forgets the answers asked so far (for tests). */
export const clearExtraWords = (): void => asked.clear();

/**
 * One small lookup in `words` per word, remembered for the tab. Without a database client, or when the lookup fails,
 * no word is an extra word, so nothing goes to the online dictionary (a failed lookup is not remembered).
 */
export const createExtraWordLookup =
  (client: SupabaseClient | null): ExtraWordLookup =>
  async (word) => {
    const known = asked.get(word);
    if (known !== undefined) return known;
    if (!client) return false;
    try {
      const { data, error } = await client.from('words').select('is_extra').eq('word', word).maybeSingle();
      if (error) return false;
      const value = data?.is_extra === true;
      asked.set(word, value);
      return value;
    } catch {
      return false;
    }
  };
