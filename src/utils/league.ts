import type { LeagueEntry, LeagueResult, LeagueRow, LeagueTier, LeagueTimeLeft, LeagueWeek, LeagueZone, MyLeague } from '../types/league';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const count = (value: unknown): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null);
const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);
const TIERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const tierOf = (value: unknown): LeagueTier | null => TIERS.find((tier) => tier === value) ?? null;

/** The tiers' locale keys, lowest first (Duolingo's ten leagues). */
export const TIER_KEYS = [
  'league.bronze',
  'league.silver',
  'league.gold',
  'league.sapphire',
  'league.ruby',
  'league.emerald',
  'league.amethyst',
  'league.pearl',
  'league.obsidian',
  'league.diamond',
] as const;

/** Every tier, lowest first, for the ladder. */
export const ALL_TIERS: readonly LeagueTier[] = TIERS;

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

const parseResult = (raw: unknown): LeagueResult | null => {
  const week = parseLeagueWeek(raw);
  const size = isRecord(raw) ? count(raw['size']) : null;
  return week && size ? { ...week, size } : null;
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
    toSafety: count(raw['to_safety']),
    group: list(raw['group'], parseEntry),
    history: list(raw['history'], parseLeagueWeek),
    result: parseResult(raw['result']),
  };
};

/** Whether a place moves up, down or stays at the week's end. */
export const zoneOf = (place: number, league: Pick<MyLeague, 'size' | 'promote' | 'demote'>): LeagueZone => {
  if (place <= league.promote) return 'up';
  if (league.size !== null && place > league.size - league.demote) return 'down';
  return 'stay';
};

/**
 * The group as it is listed: each player with their zone, and a line where the promotion zone ends and where the
 * demotion zone starts (as on Duolingo's board). Hidden players leave gaps in the places, so lines go by zone, not place.
 */
export const groupRows = (league: Pick<MyLeague, 'group' | 'size' | 'promote' | 'demote'>): LeagueRow[] =>
  league.group.flatMap((entry, index): LeagueRow[] => {
    const zone = zoneOf(entry.place, league);
    const previous = league.group[index - 1];
    const before = previous ? zoneOf(previous.place, league) : null;
    const rows: LeagueRow[] = [];
    if (before === 'up' && zone !== 'up') rows.push({ kind: 'divider', zone: 'up' });
    if (before !== null && before !== 'down' && zone === 'down') rows.push({ kind: 'divider', zone: 'down' });
    rows.push({ kind: 'entry', entry, zone });
    return rows;
  });

/** A medal for the top 3 places, as Duolingo rewards them; null below. */
export const medalOf = (place: number): string | null => ['🥇', '🥈', '🥉'][place - 1] ?? null;

/** The week's time left: whole days, or hours (at least 1) on the last day. */
export const timeLeft = (endsAt: string, now: number = Date.now()): LeagueTimeLeft => {
  const ms = Date.parse(endsAt) - now;
  if (ms < 86_400_000) return { unit: 'hours', count: Math.max(1, Math.ceil(ms / 3_600_000)) };
  return { unit: 'days', count: Math.ceil(ms / 86_400_000) };
};

/** The rules line: who moves up and down on Monday (Bronze moves nobody down, Diamond nobody up). */
export const rulesKey = (league: Pick<MyLeague, 'promote' | 'demote'>): 'league.rules' | 'league.rulesNoDown' | 'league.rulesTop' => {
  if (league.promote === 0) return 'league.rulesTop';
  return league.demote === 0 ? 'league.rulesNoDown' : 'league.rules';
};

/** The tier a finished week sent the player to. */
export const nextTier = (week: Pick<LeagueWeek, 'tier' | 'move'>): LeagueTier => {
  const step = { up: 1, down: -1, stay: 0 }[week.move];
  return tierOf(week.tier + step) ?? week.tier;
};

/** The highest tier the player has played in, counting this week; null before their first league. */
export const bestTier = (league: Pick<MyLeague, 'tier' | 'history'>): LeagueTier | null =>
  [league.tier, ...league.history.map((week) => week.tier)].reduce<LeagueTier | null>(
    (best, tier) => (tier !== null && (best === null || tier > best) ? tier : best),
    null,
  );

/** The league button's text: get out of the demotion zone, climb to the promotion zone, keep the place there, or play. */
export const buttonKey = (league: MyLeague): 'league.escape' | 'league.climb' | 'league.keep' | 'league.play' => {
  if (league.toSafety !== null) return 'league.escape';
  if (league.toPromotion !== null) return 'league.climb';
  const inPromotionZone = league.tier !== null && league.place !== null && zoneOf(league.place, league) === 'up';
  return inPromotionZone ? 'league.keep' : 'league.play';
};

/** The number the league button shows: points to safety or to the promotion zone. */
export const buttonCount = (league: Pick<MyLeague, 'toSafety' | 'toPromotion'>): number => league.toSafety ?? league.toPromotion ?? 0;
