import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchDuelRecord } from '../../src/lib/duelRecord';
import { duelRecordPath, parseDuelRecord } from '../../src/utils/duelRecord';

const ITEM = { id: 'd1', at: '2026-12-16T10:00:00Z', opponent: { name: 'Ann_A', avatar: null }, status: 'done', outcome: 'won', mine: 3, theirs: 1 };

describe('the duel record', () => {
  it('reads the database’s reply, leaving out broken duels', () => {
    expect(parseDuelRecord({ won: 1, lost: 0, drawn: 2, recent: [ITEM, { id: 'd2' }, { ...ITEM, id: 'd3', opponent: null, status: 'open', outcome: null, mine: null, theirs: null }] })).toEqual({
      won: 1,
      lost: 0,
      drawn: 2,
      recent: [
        { ...ITEM, opponent: { name: 'Ann_A', avatar: null } },
        { id: 'd3', at: ITEM.at, opponent: null, status: 'open', outcome: null, mine: null, theirs: null },
      ],
    });
    expect(parseDuelRecord({ won: -1, lost: 0, drawn: 0, recent: [] })).toBeNull();
    expect(parseDuelRecord({ won: 0, lost: 0, drawn: 0 })).toBeNull();
    expect(parseDuelRecord(null)).toBeNull();
    expect(duelRecordPath('d1')).toBe('/word-builder/duel/d1');
  });

  it('is null when it can’t be read', async () => {
    const client = (rpc: () => Promise<unknown>) => ({ rpc }) as unknown as SupabaseClient;
    expect(await fetchDuelRecord(client(async () => ({ data: { won: 0, lost: 0, drawn: 0, recent: [] }, error: null })))).toEqual({ won: 0, lost: 0, drawn: 0, recent: [] });
    expect(await fetchDuelRecord(client(async () => ({ data: null, error: { message: 'no' } })))).toBeNull();
    expect(await fetchDuelRecord(client(async () => Promise.reject(new Error('offline'))))).toBeNull();
  });
});
