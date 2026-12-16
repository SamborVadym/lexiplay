/** How rare a collected word is: the share of collectors who have it. */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic';

/** One word of the player's collection. */
export type CollectedWord = {
  word: string;
  /** When it was first found (ISO time). */
  firstFoundAt: string;
  timesFound: number;
  /** How many players have collected it. */
  players: number;
  translation: string | null;
};

/** The player's collection, and how many players collect words at all (for rarity). */
export type Collection = { collectors: number; words: CollectedWord[] };

export type CollectionSort = 'newest' | 'rarest' | 'az';

/** What the Collection tab shows: a search, a word length (null: any) and an order. */
export type CollectionFilter = { query: string; length: number | null; sort: CollectionSort };

/** The collector level: `level` 0 to 5, the words needed for the next one (null at the top) and how far along it is (0-1). */
export type CollectorLevel = { level: number; count: number; next: number | null; progress: number };
