/** The kinds of trap: false friends, word-for-word translations (calques), prepositions, mixed-up pairs, grammar slips. */
export type TrapTopic = 'false-friend' | 'calque' | 'preposition' | 'confused-pair' | 'grammar';

export type TrapLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

/** One trap. The prompt, options and example are English; the explanation is Ukrainian. */
export type Trap = {
  id: string;
  topic: TrapTopic;
  level: TrapLevel;
  /** A sentence with a gap (`___`) or a question. */
  prompt: string;
  options: readonly string[];
  /** Index into `options`. */
  correctIndex: number;
  explanationUk: string;
  /** An English sentence that uses the right form. */
  example: string;
};

/** A trap as shown: its options in this round's order. */
export type PresentedTrap = { trap: Trap; options: readonly string[]; correct: number };

export type TrapsPhase = 'intro' | 'loading' | 'playing';

export type TrapsState = {
  phase: TrapsPhase;
  /** Decides the order of each trap's options. */
  seed: number;
  traps: readonly Trap[];
  /** Equal to the number of traps once the round is finished. */
  step: number;
  /** The shown option picked, per trap answered so far. */
  picks: readonly number[];
};

export type TrapsAction =
  | { type: 'loading' }
  | { type: 'loaded'; traps: readonly Trap[]; seed: number }
  | { type: 'pick'; index: number }
  | { type: 'next' };

export type TopicScore = { topic: TrapTopic; correct: number; total: number };

export type TrapsSummary = {
  score: number;
  total: number;
  topics: readonly TopicScore[];
  missed: readonly { presented: PresentedTrap; picked: number }[];
};
