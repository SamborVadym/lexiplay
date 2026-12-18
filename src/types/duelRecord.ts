/** One of the player's recent duels, as the profile lists it. */
export type DuelRecordItem = {
  id: string;
  at: string;
  opponent: { name: string | null; avatar: string | null; deleted: boolean } | null;
  status: 'open' | 'ready' | 'done' | 'expired';
  outcome: 'won' | 'lost' | 'draw' | null;
  /** Whether the viewer has played their turn yet. */
  myTurn: 'ready' | 'playing' | 'done' | null;
  /** Both scores, once the duel is decided. */
  mine: number | null;
  theirs: number | null;
};

/** What a duel in the list says: its result, or what happens next. */
export type DuelItemState = 'won' | 'lost' | 'draw' | 'playFirst' | 'yourTurn' | 'waitingJoin' | 'waitingTurn' | 'inProgress' | 'expired';

/** Which duels a list shows: all, the undecided ones still running, or the decided ones. */
export type DuelFilter = 'all' | 'waiting' | 'finished';

/** One page of the player's duels (`my_duels`): the totals, how many wait for their move, and the page's duels. */
export type DuelRecord = { won: number; lost: number; drawn: number; yourMove: number; total: number; items: DuelRecordItem[] };

export type DuelQuery = { filter: DuelFilter; limit: number; offset: number };
