import type { LeagueEntry, LeagueTier, LeagueWeek, LeagueZone, MyLeague } from '../types/league';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const count = (value: unknown): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null);
const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);
const tierOf = (value: unknown): LeagueTier | null => ([0, 1, 2, 3] as const).find((tier) => tier === value) ?? null;

/** The tiers' locale keys, lowest first. */
export const TIER_KEYS = ['league.bronze', 'league.silver', 'league.gold', 'league.diamond'] as const;

const parseEntry = (raw: unknown): LeagueEntry | null => {
  if (!isRecord(raw)) return null;
  const points = count(raw['points']);
  const place = count(raw['place']);
  if (points === null || place === null) return null;
  return { name: text(raw['name']), avatar: text(raw['avatar']), points, place, me: raw['me'] === true };
};

const MOVES: readonly LeagueWeek['move'][] = ['up', 'down', 'stay'];

/** A finished league week (a `league_history` row or an entry of `my_league()`'s history); null when it isn't one. */
export const parseLeagueWeek = (raw: unknown): LeagueWeek | null => {
  if (!isRecord(raw)) return null;
  const week = text(raw['week']);
  const tier = tierOf(raw['tier']);
  const place = count(raw['place']);
  const points = count(raw['points']);
  const move = MOVES.find((value) => value === raw['move']);
  if (!week || tier === null || place === null || points === null || !move) return null;
  return { week, tier, place, points, move };
};

const list = <T,>(raw: unknown, parse: (item: unknown) => T | null): T[] =>
  Array.isArray(raw) ? raw.map(parse).filter((item): item is T => item !== null) : [];

/** `my_league()`'s answer; null when it isn't one. */
export const parseMyLeague = (raw: unknown): MyLeague | null => {
  if (!isRecord(raw)) return null;
  const week = text(raw['week']);
  const endsAt = text(raw['ends_at']);
  const points = count(raw['points']);
  if (!week || !endsAt || points === null) return null;
  return {
    week,
    endsAt,
    points,
    hidden: raw['hidden'] === true,
    tier: tierOf(raw['tier']),
    place: count(raw['place']),
    size: count(raw['size']),
    promote: count(raw['promote']) ?? 0,
    demote: count(raw['demote']) ?? 0,
    toPromotion: count(raw['to_promotion']),
    group: list(raw['group'], parseEntry),
    history: list(raw['history'], parseLeagueWeek),
  };
};

/** Whether a place moves up, down or stays at the week's end. */
export const zoneOf = (place: number, league: Pick<MyLeague, 'size' | 'promote' | 'demote'>): LeagueZone => {
  if (place <= league.promote) return 'up';
  if (league.size !== null && place > league.size - league.demote) return 'down';
  return 'stay';
};

/** Whole days left in the week (at least 1 on its last day). */
export const daysLeft = (endsAt: string, now: number = Date.now()): number => Math.max(1, Math.ceil((Date.parse(endsAt) - now) / 86_400_000));

/** The league button's text: climb to the promotion zone, keep the place there, or start playing. */
export const buttonKey = (league: MyLeague): 'league.climb' | 'league.keep' | 'league.play' => {
  if (league.toPromotion !== null) return 'league.climb';
  const inPromotionZone = league.tier !== null && league.place !== null && zoneOf(league.place, league) === 'up';
  return inPromotionZone ? 'league.keep' : 'league.play';
};
