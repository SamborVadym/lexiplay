import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchMyLeague } from '../../src/lib/league';
import { daysLeft, parseMyLeague, zoneOf } from '../../src/utils/league';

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
  group: [{ name: 'Ann_A', avatar: 'u1/a.webp', points: 400, place: 1, me: false }, { points: 'x' }, { name: null, avatar: null, points: 120, place: 8, me: true }],
  history: [{ week: '2026-12-07', tier: 0, place: 2, points: 900, move: 'up' }, { week: '2026-11-30', tier: 9, place: 1, points: 1, move: 'up' }],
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
      group: [
        { name: 'Ann_A', avatar: 'u1/a.webp', points: 400, place: 1, me: false },
        { name: null, avatar: null, points: 120, place: 8, me: true },
      ],
      history: [{ week: '2026-12-07', tier: 0, place: 2, points: 900, move: 'up' }],
    });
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

  it('marks the zones, and counts the days left', () => {
    const league = { size: 12, promote: 5, demote: 5 };
    expect([1, 5, 6, 7, 8, 12].map((place) => zoneOf(place, league))).toEqual(['up', 'up', 'stay', 'stay', 'down', 'down']);
    expect(zoneOf(3, { size: null, promote: 0, demote: 0 })).toBe('stay');
    const now = Date.parse('2026-12-16T10:00:00Z');
    expect(daysLeft('2026-12-20T22:00:00Z', now)).toBe(5);
    expect(daysLeft('2026-12-16T11:00:00Z', now)).toBe(1);
    expect(daysLeft('2026-12-16T09:00:00Z', now)).toBe(1);
  });

  it('is null when it can’t be read', async () => {
    const client = (rpc: () => Promise<unknown>) => ({ rpc }) as unknown as SupabaseClient;
    expect(await fetchMyLeague(client(async () => ({ data: RAW, error: null })))).toMatchObject({ points: 120 });
    expect(await fetchMyLeague(client(async () => ({ data: null, error: { message: 'no' } })))).toBeNull();
    expect(await fetchMyLeague(client(async () => Promise.reject(new Error('offline'))))).toBeNull();
  });
});
