import type { TextVariant } from './text';

/** What the database is told when a checked run starts (the countdown begins). */
export type TypingRunStart = {
  duration: number;
  variant: TextVariant;
  stopOnError: boolean;
  text: string;
};

/** What the player typed, sent when the time is up. */
export type TypingRunEnd = {
  typed: string;
  keystrokes: number;
  mistakes: number;
};

/** A checked run in progress: its name, and whether the database took it (known once the call returns). */
export type TypingRun = {
  id: string;
  started: Promise<boolean>;
};

/** What the finished test brings to `useHistory.record` to have the database check it. */
export type TypingCheck = TypingRun & Pick<TypingRunEnd, 'typed' | 'keystrokes'>;
