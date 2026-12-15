/** Colour family of a game card. Each one has its classes in `src/utils/games.ts`. */
export type Accent = 'amber' | 'emerald';

/** One game on the home page. Its texts are `game.<id>.title` and `game.<id>.description` in the locale files. */
export type Game = {
  id: string;
  /** The game's route inside Lexiplay. */
  path: string;
  /** The game's own site, until its code has moved in. Remove it with the move. */
  legacyUrl: string;
  emoji: string;
  accent: Accent;
};
