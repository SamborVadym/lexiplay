/** League tiers, lowest first: 0 Bronze, 1 Silver, 2 Gold, 3 Diamond. */
export type LeagueTier = 0 | 1 | 2 | 3;

/** One player in the viewer's league group. */
export type LeagueEntry = { name: string | null; avatar: string | null; points: number; place: number; me: boolean };

/** How one finished week ended for the viewer. */
export type LeagueWeek = { week: string; tier: LeagueTier; place: number; points: number; move: 'up' | 'down' | 'stay' };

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
  group: LeagueEntry[];
  history: LeagueWeek[];
};

/** Where a place sits in its group. */
export type LeagueZone = 'up' | 'down' | 'stay';
