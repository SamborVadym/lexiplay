import type { SupabaseClient } from '@supabase/supabase-js';
import { clearExtraWords, createExtraWordLookup, noExtraWords } from '../../../../src/games/word-builder/utils/extraWords';

const clientWith = (extras: string[], failure?: 'error' | 'throws') => {
  const from = jest.fn(() => ({
    select: () => ({
      eq: (_column: string, word: string) => {
        if (failure === 'throws') throw new Error('offline');
        return {
          maybeSingle: () =>
            Promise.resolve(
              failure === 'error'
                ? { data: null, error: { message: 'no' } }
                : { data: extras.includes(word) ? { is_extra: true } : null, error: null },
            ),
        };
      },
    }),
  }));
  return { client: { from } as unknown as SupabaseClient, from };
};

describe('createExtraWordLookup', () => {
  beforeEach(() => clearExtraWords());

  it('asks once per word and remembers the answer', async () => {
    const { client, from } = clientWith(['potion']);
    const lookup = createExtraWordLookup(client);
    expect(await lookup('potion')).toBe(true);
    expect(await lookup('potion')).toBe(true);
    expect(await lookup('nato')).toBe(false);
    expect(await lookup('nato')).toBe(false);
    expect(from).toHaveBeenCalledTimes(2);
  });

  it('knows no extra words without a client, and does not remember a failed lookup', async () => {
    expect(await createExtraWordLookup(null)('potion')).toBe(false);
    expect(await noExtraWords('potion')).toBe(false);
    expect(await createExtraWordLookup(clientWith([], 'error').client)('potion')).toBe(false);
    expect(await createExtraWordLookup(clientWith([], 'throws').client)('potion')).toBe(false);
    expect(await createExtraWordLookup(clientWith(['potion']).client)('potion')).toBe(true);
  });
});
