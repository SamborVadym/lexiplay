import type { SupabaseClient } from '@supabase/supabase-js';
import { checkedSource, finishSession, startDaily, submitWord } from '../../../../src/games/word-builder/lib/checked';
import { checkedError, parseCheckedReply, parseCheckedResult, parseCheckedStart, roundFromChecked } from '../../../../src/games/word-builder/utils/checked';

const START = {
  session: 's-1',
  big_word: 'trouble',
  translation: 'біда',
  possible: 24,
  minutes: 3,
  min_length: 3,
  seconds_left: 180,
  found: ['rot'],
  day: '2026-12-16',
  number: 1,
  counted: true,
};
const RESULT = {
  session: 's-1',
  found: ['rot'],
  answers: [{ word: 'blue', uk: 'синій' }, { word: 'rot', uk: null }, { nope: 1 }],
  day: '2026-12-16',
  number: 1,
  counted: true,
};

describe('checked rounds: replies', () => {
  it('reads a start, and nothing broken', () => {
    expect(parseCheckedStart(START)).toEqual({
      session: 's-1',
      bigWord: 'trouble',
      possible: 24,
      minutes: 3,
      minLength: 3,
      secondsLeft: 180,
      found: ['rot'],
      day: '2026-12-16',
      number: 1,
      counted: true,
    });
    expect(parseCheckedStart({ ...START, found: 'x', day: null, number: null, counted: 'yes' })).toMatchObject({ found: [], day: null, number: null, counted: false });
    expect(parseCheckedStart({ ...START, possible: '24' })).toBeNull();
    expect(parseCheckedStart({ ...START, session: '' })).toBeNull();
    expect(parseCheckedStart(null)).toBeNull();
  });

  it('reads a result with every answer and its translation', () => {
    expect(parseCheckedResult(RESULT)).toEqual({
      session: 's-1',
      found: ['rot'],
      answers: ['blue', 'rot'],
      translations: { blue: 'синій' },
      day: '2026-12-16',
      number: 1,
      counted: true,
    });
    expect(parseCheckedResult({ ...RESULT, session: null })).toBeNull();
    expect(parseCheckedResult({ session: 's' })).toBeNull();
  });

  it('turns a database reply into what the player is told', () => {
    expect(parseCheckedReply('not_word')).toBe('not_word');
    expect(parseCheckedReply(null)).toBe('failed');
    expect(checkedError('duplicate')).toBe('duplicate');
    expect(checkedError('short')).toBe('too-short');
    expect(checkedError('not_word')).toBe('not-a-word');
    expect(checkedError('time_up')).toBeNull();
    expect(checkedError('too_fast')).toBe('check-failed');
    expect(checkedError('failed')).toBe('check-failed');
  });

  it('builds the round the database wrote, for the stats', () => {
    const result = parseCheckedResult(RESULT);
    expect(result && roundFromChecked(result, { bigWord: 'trouble', minutes: 3, minLength: 3 }, new Date('2026-12-16T10:00:00Z'))).toEqual({
      clientId: 's-1',
      playedAt: '2026-12-16T10:00:00.000Z',
      durationMinutes: 3,
      minWordLength: 3,
      bigWord: 'trouble',
      dailyDate: '2026-12-16',
      foundWords: ['rot'],
      missedCount: 1,
    });
    expect(result && roundFromChecked({ ...result, counted: false }, { bigWord: 'trouble', minutes: 3, minLength: 3 }).dailyDate).toBeNull();
  });
});

describe('checked rounds: database calls', () => {
  it('calls the functions with the session and word', async () => {
    const rpc = jest.fn(async (name: string) => ({
      data: ({ start_daily: START, submit_word: 'ok' } as Record<string, unknown>)[name] ?? RESULT,
      error: null,
    }));
    const source = checkedSource({ rpc } as unknown as SupabaseClient);
    expect((await source.startDaily())?.bigWord).toBe('trouble');
    expect(await source.submit('s-1', 'rot')).toBe('ok');
    expect(rpc).toHaveBeenCalledWith('submit_word', { p_session: 's-1', p_word: 'rot' });
    expect((await source.finish('s-1'))?.answers).toEqual(['blue', 'rot']);
    expect(rpc).toHaveBeenCalledWith('finish_session', { p_session: 's-1' });
  });

  it('fails softly when the database refuses or can’t be reached', async () => {
    const refusing = { rpc: async () => ({ data: null, error: { message: 'no' } }) } as unknown as SupabaseClient;
    expect(await startDaily(refusing)).toBeNull();
    expect(await submitWord(refusing, 's', 'rot')).toBe('failed');
    const throwing = { rpc: () => Promise.reject(new Error('offline')) } as unknown as SupabaseClient;
    expect(await finishSession(throwing, 's')).toBeNull();
  });
});
