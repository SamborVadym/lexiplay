import { applyInput, countCorrectChars, initialTypingState } from './typing';
import type { ProgressPoint, TestSession, TestStatus } from '../types/session';

/** What the Start overlay and the typing area show: the countdown sits between idle and running. */
export const testStatus = (status: TestSession['status'], countdownEndsAt: number | null): TestStatus => {
  if (status === 'finished') return 'finished';
  return countdownEndsAt !== null ? 'countdown' : status;
};

/** How long the countdown lasts between pressing Start and the timer starting. */
export const COUNTDOWN_MS = 3000;

export const createSession = (): TestSession => ({
  status: 'idle',
  typing: initialTypingState,
  timeline: [],
  startedAt: null,
  endedAt: null,
});

const finishAt = (session: TestSession, endedAt: number): TestSession => ({
  ...session,
  status: 'finished',
  endedAt,
});

const isTimeUp = (startedAt: number, now: number, durationMs: number): boolean =>
  now - startedAt >= durationMs;

/** Starts the timer of an idle test, at the moment the countdown ended. */
export const startSession = (session: TestSession, now: number): TestSession =>
  session.status === 'idle' ? { ...session, status: 'running', startedAt: now } : session;

/** The number to show during the countdown: 3, 2, 1. */
export const getCountdownSeconds = (endsAt: number, now: number): number =>
  Math.max(1, Math.ceil((endsAt - now) / 1000));

/** Handles a change of the input. The first change starts the timer. */
export const handleInput = (
  session: TestSession,
  target: string,
  value: string,
  now: number,
  durationMs: number,
  stopOnError = false,
): TestSession => {
  if (session.status === 'finished') {
    return session;
  }

  const startedAt = session.startedAt ?? now;

  if (isTimeUp(startedAt, now, durationMs)) {
    return finishAt(session, startedAt + durationMs);
  }

  const typing = applyInput(session.typing, target, value, stopOnError);
  const point: ProgressPoint = {
    at: now - startedAt,
    correctChars: countCorrectChars(target, typing.typed),
    mistakes: typing.mistakes,
  };
  const running: TestSession = {
    ...session,
    status: 'running',
    typing,
    timeline: [...session.timeline, point],
    startedAt,
  };

  return typing.typed.length >= target.length ? finishAt(running, now) : running;
};

/** Finishes a running test once its time is up. */
export const handleTick = (session: TestSession, now: number, durationMs: number): TestSession =>
  session.status === 'running' &&
  session.startedAt !== null &&
  isTimeUp(session.startedAt, now, durationMs)
    ? finishAt(session, session.startedAt + durationMs)
    : session;

export const getElapsedMs = (session: TestSession, now: number): number =>
  session.startedAt === null ? 0 : (session.endedAt ?? now) - session.startedAt;

export const getRemainingSeconds = (
  session: TestSession,
  now: number,
  durationMs: number,
): number => Math.max(0, Math.ceil((durationMs - getElapsedMs(session, now)) / 1000));
