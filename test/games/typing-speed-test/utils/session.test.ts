import {
  createSession,
  getElapsedMs,
  getRemainingSeconds,
  handleInput,
  handleTick,
  COUNTDOWN_MS,
  getCountdownSeconds,
  startSession,
} from '../../../../src/games/typing-speed-test/utils/session';

const DURATION = 15_000;

describe('session', () => {
  it('starts on the first input', () => {
    const session = handleInput(createSession(), 'abc', 'a', 1000, DURATION);

    expect(session.status).toBe('running');
    expect(session.startedAt).toBe(1000);
    expect(session.typing.typed).toBe('a');
  });

  it('keeps the start time on later input', () => {
    const first = handleInput(createSession(), 'abc', 'a', 1000, DURATION);
    const second = handleInput(first, 'abc', 'ab', 2000, DURATION);

    expect(second.startedAt).toBe(1000);
    expect(second.typing.typed).toBe('ab');
    expect(second.timeline).toEqual([
      { at: 0, correctChars: 1, mistakes: 0 },
      { at: 1000, correctChars: 2, mistakes: 0 },
    ]);
  });

  it('finishes when the whole text is typed', () => {
    const first = handleInput(createSession(), 'ab', 'a', 1000, DURATION);
    const done = handleInput(first, 'ab', 'ab', 3000, DURATION);

    expect(done.status).toBe('finished');
    expect(done.endedAt).toBe(3000);
    expect(handleInput(done, 'ab', 'a', 4000, DURATION)).toBe(done);
  });

  it('ignores input that arrives after the time is up', () => {
    const first = handleInput(createSession(), 'abc', 'a', 1000, DURATION);
    const late = handleInput(first, 'abc', 'ab', 1000 + DURATION + 50, DURATION);

    expect(late.status).toBe('finished');
    expect(late.endedAt).toBe(1000 + DURATION);
    expect(late.typing.typed).toBe('a');
  });

  it('finishes on a tick once time is up', () => {
    const idle = createSession();
    expect(handleTick(idle, 99_999, DURATION)).toBe(idle);

    const running = handleInput(idle, 'abc', 'a', 1000, DURATION);
    expect(handleTick(running, 5000, DURATION)).toBe(running);

    const finished = handleTick(running, 1000 + DURATION, DURATION);
    expect(finished.status).toBe('finished');
    expect(finished.endedAt).toBe(1000 + DURATION);
  });

  it('reports elapsed and remaining time', () => {
    const idle = createSession();
    expect(getElapsedMs(idle, 5000)).toBe(0);
    expect(getRemainingSeconds(idle, 5000, DURATION)).toBe(15);

    const running = handleInput(idle, 'abc', 'a', 1000, DURATION);
    expect(getElapsedMs(running, 3500)).toBe(2500);
    expect(getRemainingSeconds(running, 3500, DURATION)).toBe(13);

    const finished = handleTick(running, 20_000, DURATION);
    expect(getElapsedMs(finished, 99_000)).toBe(DURATION);
    expect(getRemainingSeconds(finished, 99_000, DURATION)).toBe(0);
  });

  it('starts the timer of an idle test at the moment the countdown ended', () => {
    const started = startSession(createSession(), 5000);

    expect(started.status).toBe('running');
    expect(started.startedAt).toBe(5000);
    expect(getRemainingSeconds(started, 5000, DURATION)).toBe(15);
    // A test that is already running or finished is left alone.
    expect(startSession(started, 9000)).toBe(started);
    const done = handleInput(started, 'a', 'a', 6000, DURATION);
    expect(startSession(done, 9000)).toBe(done);
  });

  it('counts the countdown down as 3, 2, 1 and never shows 0', () => {
    expect(COUNTDOWN_MS).toBe(3000);
    expect(getCountdownSeconds(3000, 0)).toBe(3);
    expect(getCountdownSeconds(3000, 1)).toBe(3);
    expect(getCountdownSeconds(3000, 1000)).toBe(2);
    expect(getCountdownSeconds(3000, 2001)).toBe(1);
    expect(getCountdownSeconds(3000, 2999)).toBe(1);
    expect(getCountdownSeconds(3000, 3500)).toBe(1);
  });
});
