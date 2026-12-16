/** A duel player's public face: the name they show (null: none) and their photo. */
export type DuelPerson = { name: string | null; avatar: string | null };

/** One side's turn: not played, being played, or played (then with its score and words, once both have played). */
export type DuelSide = {
  turn: 'none' | 'ready' | 'playing' | 'done';
  score: number | null;
  words: string[];
  longest: number | null;
};

export type DuelStatus = 'open' | 'ready' | 'done' | 'expired';

/** A duel as the viewer sees it (`me` is null for anyone but its two players). */
export type DuelView = {
  id: string;
  status: DuelStatus;
  me: 'creator' | 'opponent' | null;
  deadline: string;
  creator: DuelPerson;
  opponent: DuelPerson | null;
  mine: DuelSide | null;
  theirs: DuelSide | null;
  /** Shown only once both have played. */
  bigWord: string | null;
  winner: 'me' | 'them' | 'creator' | 'opponent' | 'draw' | null;
  /** This duel's rematch, once one of the players asked for it (players only). */
  rematch: string | null;
};

/** One player's column in a duel's result. */
export type DuelColumn = { who: 'me' | 'them'; person: DuelPerson | null; side: DuelSide | null; won: boolean };
