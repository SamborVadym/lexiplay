import type { SupabaseClient } from '@supabase/supabase-js';
import { FALLBACK_TRAPS } from '../../../../src/games/english-traps/data/fallbackTraps';
import { fromRow, loadTraps } from '../../../../src/games/english-traps/lib/traps';

const ROW = {
  id: 't1',
  topic: 'preposition',
  level: 'A2',
  prompt: 'It depends ___ the weather.',
  options: ['on', 'from', 'of', 'by'],
  correct_index: 0,
  explanation_uk: 'Залежати від — depend on.',
  example_en: 'The price depends on the size.',
};

const client = (rpc: () => Promise<unknown>) => ({ rpc }) as unknown as SupabaseClient;

describe('loading traps', () => {
  it('reads a database row, and nothing broken', () => {
    expect(fromRow(ROW)).toEqual({
      id: 't1',
      topic: 'preposition',
      level: 'A2',
      prompt: 'It depends ___ the weather.',
      options: ['on', 'from', 'of', 'by'],
      correctIndex: 0,
      explanationUk: 'Залежати від — depend on.',
      example: 'The price depends on the size.',
    });
    expect(fromRow({ ...ROW, topic: 'idiom' })).toBeNull();
    expect(fromRow({ ...ROW, options: ['on', 'on', 'of', 'by'] })).toBeNull();
    expect(fromRow({ ...ROW, options: 'on' })).toBeNull();
    expect(fromRow({ ...ROW, correct_index: 4 })).toBeNull();
    expect(fromRow({ ...ROW, example_en: ' ' })).toBeNull();
    expect(fromRow(null)).toBeNull();
  });

  it('takes ten from the database when it has them, else the bundled set', async () => {
    const rows = Array.from({ length: 12 }, (_, index) => ({ ...ROW, id: `t${index}` }));
    expect(await loadTraps(client(async () => ({ data: rows, error: null })), 10, Math.random)).toHaveLength(10);
    const bundled = new Set(FALLBACK_TRAPS.map(({ id }) => id));
    for (const reply of [async () => ({ data: rows.slice(0, 3), error: null }), async () => ({ data: null, error: { message: 'no' } }), async () => Promise.reject(new Error('offline'))]) {
      const traps = await loadTraps(client(reply), 10, Math.random);
      expect(traps).toHaveLength(10);
      expect(traps.every(({ id }) => bundled.has(id))).toBe(true);
    }
    expect(await loadTraps(null, 10, Math.random)).toHaveLength(10);
  });
});
