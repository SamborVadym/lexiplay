import type { useTypingTest } from '../hooks/useTypingTest';
import type { TypingState } from './typing';

export type SessionStatus = 'idle' | 'running' | 'finished';

/** What the page shows: a session status, or the countdown between Start and the timer. */
export type TestStatus = SessionStatus | 'countdown';

/** Progress after one input, for the speed chart. */
export interface ProgressPoint {
  /** Milliseconds since the start. */
  at: number;
  correctChars: number;
  mistakes: number;
}

export interface TestSession {
  status: SessionStatus;
  typing: TypingState;
  timeline: readonly ProgressPoint[];
  startedAt: number | null;
  endedAt: number | null;
}

/** Everything useTypingTest gives the page. */
export type TypingTest = ReturnType<typeof useTypingTest>;
