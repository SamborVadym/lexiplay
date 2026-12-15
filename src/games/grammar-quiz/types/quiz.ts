/** The five levels questions are written for. */
export type QuizLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

/** One grammar question. The prompt and the four options are English; the explanation of the rule comes in both languages. */
export type Question = {
  id: string;
  /** A short slug such as `present-perfect`, used to group results. */
  topic: string;
  level: QuizLevel;
  prompt: string;
  options: readonly string[];
  /** Index into `options`. */
  correctIndex: number;
  explanationUk: string;
  explanationEn: string;
};

/** The questions of one attempt, in order. The seed also decides the order of each question's options, so a retry looks the same. */
export type Attempt = { seed: number; questions: readonly Question[] };

/** A question as shown: its options in this attempt's order. */
export type PresentedQuestion = { question: Question; options: readonly string[]; correct: number };

export type QuizPhase = 'intro' | 'loading' | 'playing';

export type QuizState = {
  phase: QuizPhase;
  attempt: Attempt | null;
  /** Equal to the number of questions once the quiz is finished. */
  step: number;
  /** The shown option the person picked, per question answered so far. */
  picks: readonly number[];
  startedAt: number;
  finishedAt: number | null;
};

export type QuizAction =
  | { type: 'loading' }
  | { type: 'loaded'; attempt: Attempt; now: number }
  | { type: 'pick'; index: number }
  | { type: 'next'; now: number }
  | { type: 'retry'; now: number }
  | { type: 'reset' };

export type TopicResult = { topic: string; correct: number; total: number };

export type QuizSummary = {
  score: number;
  total: number;
  elapsedMs: number;
  topics: readonly TopicResult[];
  /** The questions answered wrongly, with what was picked. */
  missed: readonly { presented: PresentedQuestion; picked: number }[];
};
