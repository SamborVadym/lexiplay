/** A server-checked round as it starts: the word and its rules, never its answers. */
export type CheckedStart = {
  session: string;
  bigWord: string;
  /** How many words the round has (to show "0 of 24"). */
  possible: number;
  minutes: number;
  minLength: number;
  secondsLeft: number;
  /** Words already accepted (when a reload picks up a running attempt). */
  found: string[];
  /** The Kyiv day and challenge number of a daily attempt. */
  day: string | null;
  number: number | null;
  /** The day's first attempt: the one on the daily board. */
  counted: boolean;
};

/** The database's answer to one typed word. */
export type CheckedReply = 'ok' | 'duplicate' | 'short' | 'not_word' | 'too_fast' | 'time_up' | 'failed';

/** A finished checked round: what was found and, now, every answer. */
export type CheckedResult = {
  session: string;
  found: string[];
  answers: string[];
  translations: Record<string, string>;
  day: string | null;
  number: number | null;
  counted: boolean;
};

/** How a game plays checked rounds (when signed in with Supabase). */
export type CheckedSource = {
  startDaily: () => Promise<CheckedStart | null>;
  submit: (session: string, word: string) => Promise<CheckedReply>;
  finish: (session: string) => Promise<CheckedResult | null>;
};
