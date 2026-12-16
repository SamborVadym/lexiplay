/** One of the player's recent duels, as the profile lists it. */
export type DuelRecordItem = {
  id: string;
  at: string;
  opponent: { name: string | null; avatar: string | null } | null;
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

/** The player's duel record: decided duels counted, and the 10 most recent duels. */
export type DuelRecord = { won: number; lost: number; drawn: number; recent: DuelRecordItem[] };
