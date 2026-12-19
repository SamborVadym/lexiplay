import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchMyLeague, seeLeagueResult } from '../../src/lib/league';
import { bestTier, buttonCount, buttonKey, groupRows, medalOf, nextTier, parseMyLeague, rulesKey, timeLeft, zoneOf } from '../../src/utils/league';

const RAW = {
  week: '2026-12-14',
  ends_at: '2026-12-20T22:00:00+00:00',
  points: 120,
  hidden: false,
  tier: 1,
  place: 8,
  size: 12,
  promote: 5,
  demote: 5,
  to_promotion: 31,
  to_safety: null,
  group: [{ name: 'Ann_A', avatar: 'u1/a.webp', points: 400, place: 1, me: false }, { points: 'x' }, { name: null, avatar: null, points: 120, place: 8, me: true }],
  history: [{ week: '2026-12-07', tier: 0, place: 2, points: 900, move: 'up' }, { week: '2026-11-30', tier: 10, place: 1, points: 1, move: 'up' }],
  result: { week: '2026-12-07', tier: 0, place: 2, points: 900, move: 'up', size: 30 },
};

describe('the weekly league', () => {
  it('reads the database’s reply, leaving out broken rows', () => {
    expect(parseMyLeague(RAW)).toEqual({
      week: '2026-12-14',
      endsAt: '2026-12-20T22:00:00+00:00',
      points: 120,
      hidden: false,
      tier: 1,
      place: 8,
      size: 12,
      promote: 5,
      demote: 5,
      toPromotion: 31,
      toSafety: null,
      group: [
        { name: 'Ann_A', avatar: 'u1/a.webp', points: 400, place: 1, me: false },
        { name: null, avatar: null, points: 120, place: 8, me: true },
      ],
      history: [{ week: '2026-12-07', tier: 0, place: 2, points: 900, move: 'up' }],
      result: { week: '2026-12-07', tier: 0, place: 2, points: 900, move: 'up', size: 30 },
    });
    expect(parseMyLeague({ ...RAW, result: { ...RAW.result, size: 0 } })?.result).toBeNull();
    expect(parseMyLeague({ ...RAW, result: 'x', to_safety: 4 })).toMatchObject({ result: null, toSafety: 4 });
    expect(parseMyLeague({ ...RAW, tier: null, place: null, size: null, promote: null, demote: null, to_promotion: null, group: null, history: 'x' })).toMatchObject({
      tier: null,
      place: null,
      promote: 0,
      demote: 0,
      toPromotion: null,
      group: [],
      history: [],
    });
    expect(parseMyLeague({ ...RAW, points: -1 })).toBeNull();
    expect(parseMyLeague(null)).toBeNull();
  });

  it('marks the zones, and counts the days left, then the hours on the last day', () => {
    const league = { size: 12, promote: 5, demote: 5 };
    expect([1, 5, 6, 7, 8, 12].map((place) => zoneOf(place, league))).toEqual(['up', 'up', 'stay', 'stay', 'down', 'down']);
    expect(zoneOf(3, { size: null, promote: 0, demote: 0 })).toBe('stay');
    const now = Date.parse('2026-12-16T10:00:00Z');
    expect(timeLeft('2026-12-20T22:00:00Z', now)).toEqual({ unit: 'days', count: 5 });
    expect(timeLeft('2026-12-17T10:00:00Z', now)).toEqual({ unit: 'days', count: 1 });
    expect(timeLeft('2026-12-16T15:30:00Z', now)).toEqual({ unit: 'hours', count: 6 });
    expect(timeLeft('2026-12-16T09:00:00Z', now)).toEqual({ unit: 'hours', count: 1 });
  });

  it('draws a line where the promotion zone ends and where the demotion zone starts', () => {
    const entry = (place: number) => ({ name: null, avatar: null, points: 0, place, me: false });
    const shape = (places: number[], promote: number, demote: number) =>
      groupRows({ group: places.map(entry), size: places.at(-1) ?? 0, promote, demote }).map((row) => (row.kind === 'entry' ? row.entry.place : row.zone));
    expect(shape([1, 2, 3, 4, 5], 2, 1)).toEqual([1, 2, 'up', 3, 4, 'down', 5]);
    expect(shape([1, 2, 3], 1, 2)).toEqual([1, 'up', 'down', 2, 3]);
    // Bronze moves nobody down, Diamond nobody up; a hidden player's gap (place 3) changes nothing.
    expect(shape([1, 2, 4], 2, 0)).toEqual([1, 2, 'up', 4]);
    expect(shape([1, 2, 4], 0, 1)).toEqual([1, 2, 'down', 4]);
    expect(shape([1], 1, 0)).toEqual([1]);
  });

  it('gives medals to the top 3, picks the rules line, and works out the next and the best league', () => {
    expect([1, 2, 3, 4].map(medalOf)).toEqual(['🥇', '🥈', '🥉', null]);
    expect(rulesKey({ promote: 20, demote: 0 })).toBe('league.rulesNoDown');
    expect(rulesKey({ promote: 0, demote: 5 })).toBe('league.rulesTop');
    expect(rulesKey({ promote: 7, demote: 5 })).toBe('league.rules');
    expect(nextTier({ tier: 3, move: 'up' })).toBe(4);
    expect(nextTier({ tier: 3, move: 'down' })).toBe(2);
    expect(nextTier({ tier: 9, move: 'up' })).toBe(9);
    expect(nextTier({ tier: 0, move: 'stay' })).toBe(0);
    const week = (tier: 0 | 4) => ({ week: '2026-12-07', tier, place: 1, points: 1, move: 'stay' as const });
    expect(bestTier({ tier: 2, history: [week(4), week(0)] })).toBe(4);
    expect(bestTier({ tier: null, history: [] })).toBeNull();
    expect(bestTier({ tier: null, history: [week(0)] })).toBe(0);
  });

  it('asks to escape the demotion zone first, then to climb, keep the place or play', () => {
    const parsed = parseMyLeague(RAW);
    if (!parsed) throw new Error('unreadable');
    const league = parsed;
    expect(buttonKey({ ...league, toSafety: 3 })).toBe('league.escape');
    expect(buttonCount({ toSafety: 3, toPromotion: 9 })).toBe(3);
    expect(buttonKey(league)).toBe('league.climb');
    expect(buttonCount({ toSafety: null, toPromotion: 9 })).toBe(9);
    expect(buttonKey({ ...league, toPromotion: null, place: 2 })).toBe('league.keep');
    expect(buttonKey({ ...league, toPromotion: null, tier: null })).toBe('league.play');
    expect(buttonCount({ toSafety: null, toPromotion: null })).toBe(0);
  });

  it('is null when it can’t be read', async () => {
    const client = (rpc: () => Promise<unknown>) => ({ rpc }) as unknown as SupabaseClient;
    expect(await fetchMyLeague(client(async () => ({ data: RAW, error: null })))).toMatchObject({ points: 120 });
    expect(await fetchMyLeague(client(async () => ({ data: null, error: { message: 'no' } })))).toBeNull();
    expect(await fetchMyLeague(client(async () => Promise.reject(new Error('offline'))))).toBeNull();
  });

  it('marks a result seen, quietly when offline', async () => {
    const rpc = jest.fn(async () => ({ data: null, error: null }));
    await seeLeagueResult({ rpc } as unknown as SupabaseClient, '2026-12-07');
    expect(rpc).toHaveBeenCalledWith('see_league_result', { p_week: '2026-12-07' });
    await expect(seeLeagueResult({ rpc: async () => Promise.reject(new Error('offline')) } as unknown as SupabaseClient, '2026-12-07')).resolves.toBeUndefined();
  });
});
