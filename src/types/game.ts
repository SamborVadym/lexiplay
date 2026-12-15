/** Colour family of a game card. Each one has its classes in `src/utils/games.ts`. */
export type Accent = 'amber' | 'emerald';

/** One game on the home page. Its texts are `game.<id>.title` and `game.<id>.description` in the locale files. */
export type Game = {
  id: string;
  /** Where the card leads. A live site for now; the game's own route once it becomes a module of this app. */
  url: string;
  emoji: string;
  accent: Accent;
};
