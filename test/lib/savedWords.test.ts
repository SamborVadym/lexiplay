import type { SupabaseClient } from '@supabase/supabase-js';
import { addSavedWords, fetchSavedWords, removeSavedWord } from '../../src/lib/savedWords';

const failing = (error: unknown) =>
  ({
    from: () => ({
      select: () => ({ order: async () => ({ data: null, error }) }),
      upsert: async () => ({ error }),
      delete: () => ({ eq: async () => ({ error }) }),
    }),
  }) as unknown as SupabaseClient;
const offline = { from: () => { throw new Error('offline'); } } as unknown as SupabaseClient;

describe('saved words in the account', () => {
  it('reports when the account can’t be read or written', async () => {
    const refused = failing({ message: 'no' });
    expect(await fetchSavedWords(refused)).toBeNull();
    expect(await addSavedWords(refused, ['tea'])).toBe(false);
    expect(await removeSavedWord(refused, 'tea')).toBe(false);
    expect(await fetchSavedWords(offline)).toBeNull();
    expect(await addSavedWords(offline, ['tea'])).toBe(false);
    expect(await removeSavedWord(offline, 'tea')).toBe(false);
  });

  it('skips writing nothing, and ignores rows that are not words', async () => {
    expect(await addSavedWords(offline, [])).toBe(true);
    const odd = { from: () => ({ select: () => ({ order: async () => ({ data: [{ word: 'tea' }, { word: 3 }, null], error: null }) }) }) };
    expect(await fetchSavedWords(odd as unknown as SupabaseClient)).toEqual(['tea']);
  });
});
