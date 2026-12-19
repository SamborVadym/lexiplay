/**
 * League tiers, lowest first, as in Duolingo: 0 Bronze, 1 Silver, 2 Gold, 3 Sapphire, 4 Ruby, 5 Emerald, 6 Amethyst,
 * 7 Pearl, 8 Obsidian, 9 Diamond.
 */
export type LeagueTier = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** One player in the viewer's league group. */
export type LeagueEntry = { name: string | null; avatar: string | null; points: number; place: number; me: boolean };

/** How one finished week ended for the viewer. */
export type LeagueWeek = { week: string; tier: LeagueTier; place: number; points: number; move: 'up' | 'down' | 'stay' };

/** Last week's ending, shown once in the results dialog: `tier` is the tier it was played in, `size` the group's size. */
export type LeagueResult = LeagueWeek & { size: number };

/** The viewer's league this week (`my_league()`). `tier` is null until they join (by scoring points while shown on boards). */
export type MyLeague = {
  week: string;
  endsAt: string;
  points: number;
  /** Hidden from leaderboards: points only, no league. */
  hidden: boolean;
  tier: LeagueTier | null;
  place: number | null;
  size: number | null;
  /** How many places move up / down in this group at the week's end. */
  promote: number;
  demote: number;
  /** Points needed to reach the promotion zone; null when already in it (or in Diamond). */
  toPromotion: number | null;
  /** Points needed to leave the demotion zone; null when not in it. */
  toSafety: number | null;
  group: LeagueEntry[];
  history: LeagueWeek[];
  /** Last week's ending until it has been seen. */
  result: LeagueResult | null;
};

/** Where a place sits in its group. */
export type LeagueZone = 'up' | 'down' | 'stay';

/** A line of the group list: a player, or the line where a zone starts or ends. */
export type LeagueRow = { kind: 'entry'; entry: LeagueEntry; zone: LeagueZone } | { kind: 'divider'; zone: 'up' | 'down' };

/** How long the week has left: whole days, or hours on its last day. */
export type LeagueTimeLeft = { unit: 'days' | 'hours'; count: number };
