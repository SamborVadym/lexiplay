import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchDuelRecord } from '../../src/lib/duelRecord';
import { duelItemState, duelRecordPath, duelsToShow, parseDuelRecord } from '../../src/utils/duelRecord';

const ITEM = { id: 'd1', at: '2026-12-16T10:00:00Z', opponent: { name: 'Ann_A', avatar: null }, status: 'done', outcome: 'won', myTurn: 'done', mine: 3, theirs: 1 };

describe('the duel record', () => {
  it('reads the database’s reply, leaving out broken duels', () => {
    expect(parseDuelRecord({ won: 1, lost: 0, drawn: 2, recent: [ITEM, { id: 'd2' }, { ...ITEM, my_turn: 'done', id: 'd3', opponent: null, status: 'open', outcome: null, mine: null, theirs: null }] })).toEqual({
      won: 1,
      lost: 0,
      drawn: 2,
      recent: [
        { ...ITEM, myTurn: null },
        { id: 'd3', at: ITEM.at, opponent: null, status: 'open', outcome: null, myTurn: 'done', mine: null, theirs: null },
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

  it('says what each duel needs, puts what needs you first, and drops duels nobody joined before they expired', () => {
    const item = (id: string, over: object) => ({ ...ITEM, id, outcome: null, ...over }) as Parameters<typeof duelItemState>[0];
    const items = [
      item('won', { outcome: 'won' }),
      item('join', { status: 'open', opponent: null, myTurn: 'done' }),
      item('turn', { status: 'ready', myTurn: 'done' }),
      item('mine', { status: 'ready', myTurn: 'ready' }),
      item('new', { status: 'open', opponent: null, myTurn: 'ready' }),
      item('old', { status: 'expired' }),
      item('gone', { status: 'expired', opponent: null }),
      item('unknown', { status: 'ready', myTurn: null }),
    ];
    expect(items.map(duelItemState)).toEqual(['won', 'waitingJoin', 'waitingTurn', 'yourTurn', 'playFirst', 'expired', 'expired', 'inProgress']);
    expect(duelsToShow(items, 10).map(({ id }) => id)).toEqual(['mine', 'new', 'won', 'join', 'turn', 'old', 'unknown']);
  });
});
