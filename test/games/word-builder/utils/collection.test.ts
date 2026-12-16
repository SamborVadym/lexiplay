import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchCollection } from '../../../../src/games/word-builder/lib/collection';
import type { CollectedWord } from '../../../../src/games/word-builder/types/collection';
import { collectorLevel, filterCollection, newWordCount, parseCollection, rarityOf } from '../../../../src/games/word-builder/utils/collection';

const word = (text: string, first: string, players = 1): CollectedWord => ({ word: text, firstFoundAt: first, timesFound: 1, players, translation: null });

describe('the word collection', () => {
  it('reads the database’s reply, and nothing broken', () => {
    expect(
      parseCollection({
        collectors: 4,
        words: [{ word: 'rot', first: '2026-12-01T10:00:00Z', times: 2, players: 3, uk: 'гниль' }, { word: 'tub', first: '2026-12-02', times: 1, players: 1, uk: null }, { word: 'x' }],
      }),
    ).toEqual({
      collectors: 4,
      words: [
        { word: 'rot', firstFoundAt: '2026-12-01T10:00:00Z', timesFound: 2, players: 3, translation: 'гниль' },
        { word: 'tub', firstFoundAt: '2026-12-02', timesFound: 1, players: 1, translation: null },
      ],
    });
    expect(parseCollection({ words: [{ word: 'rot', first: 'd', times: 'x', players: 1 }], collectors: 1 })?.words).toEqual([]);
    expect(parseCollection({ collectors: 'x', words: [] })).toBeNull();
    expect(parseCollection(null)).toBeNull();
  });

  it('rates a word by the share of collectors who have it', () => {
    expect(rarityOf(5, 10)).toBe('common');
    expect(rarityOf(2, 10)).toBe('uncommon');
    expect(rarityOf(1, 20)).toBe('rare');
    expect(rarityOf(1, 100)).toBe('epic');
    expect(rarityOf(0, 0)).toBe('common');
  });

  it('gives the collector level and the way to the next one', () => {
    expect(collectorLevel(0)).toEqual({ level: 0, count: 0, next: 50, progress: 0 });
    expect(collectorLevel(100)).toEqual({ level: 1, count: 100, next: 150, progress: 0.5 });
    expect(collectorLevel(3000)).toEqual({ level: 5, count: 3000, next: null, progress: 1 });
  });

  it('searches, filters by length and sorts', () => {
    const words = [word('rot', '2026-12-01', 5), word('tubes', '2026-12-03', 1), word('blue', '2026-12-02', 1), word('trouble', '2026-12-02', 2)];
    const order = (filter: Parameters<typeof filterCollection>[1]) => filterCollection(words, filter).map((item) => item.word);
    expect(order({ query: '', length: null, sort: 'newest' })).toEqual(['tubes', 'blue', 'trouble', 'rot']);
    expect(order({ query: '', length: null, sort: 'rarest' })).toEqual(['tubes', 'blue', 'trouble', 'rot']);
    expect(order({ query: '', length: null, sort: 'az' })).toEqual(['blue', 'rot', 'trouble', 'tubes']);
    expect(order({ query: ' UB ', length: null, sort: 'az' })).toEqual(['trouble', 'tubes']);
    expect(order({ query: '', length: 4, sort: 'az' })).toEqual(['blue']);
    expect(order({ query: '', length: 7, sort: 'az' })).toEqual(['trouble']);
  });

  it('counts a round’s words that are new', () => {
    expect(newWordCount(['rot', 'tub', 'tub', 'blue'], new Set(['rot']))).toBe(2);
  });

  it('reads the collection from the database, softly failing', async () => {
    const rpc = jest.fn(async () => ({ data: { collectors: 1, words: [] }, error: null }));
    expect(await fetchCollection({ rpc } as unknown as SupabaseClient)).toEqual({ collectors: 1, words: [] });
    expect(rpc).toHaveBeenCalledWith('my_collection');
    expect(await fetchCollection({ rpc: async () => ({ data: null, error: { message: 'no' } }) } as unknown as SupabaseClient)).toBeNull();
    expect(await fetchCollection({ rpc: () => Promise.reject(new Error('offline')) } as unknown as SupabaseClient)).toBeNull();
  });
});
