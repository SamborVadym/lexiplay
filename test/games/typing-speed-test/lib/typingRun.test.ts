import type { SupabaseClient } from '@supabase/supabase-js';
import { finishTypingRun, startTypingRun } from '../../../../src/games/typing-speed-test/lib/typingRun';

const client = (reply: () => Promise<unknown>) => {
  const rpc = jest.fn(reply);
  return { client: { rpc } as unknown as SupabaseClient, rpc };
};
const START = { duration: 60, variant: 'paragraphs', stopOnError: true, text: 'The morning train' } as const;
const END = { typed: 'The', keystrokes: 4, mistakes: 1 };
const ROW = { client_id: 'run-1', played_at: '2026-12-18T10:00:00Z', duration_s: 60, variant: 'paragraphs', stop_on_error: true, wpm: '41.0', raw_wpm: '44.0', accuracy: '96.0', mistakes: 3 };

describe('starting a run', () => {
  it('sends the test and the text under the run’s name', async () => {
    const { client: c, rpc } = client(async () => ({ data: 'run-1', error: null }));
    expect(await startTypingRun(c, 'run-1', START)).toBe(true);
    expect(rpc).toHaveBeenCalledWith('start_typing_run', {
      p_run: 'run-1',
      p_duration: 60,
      p_variant: 'paragraphs',
      p_stop_on_error: true,
      p_text: 'The morning train',
    });
  });

  it('says false when the server refuses or can’t be reached', async () => {
    expect(await startTypingRun(client(async () => ({ data: null, error: { message: 'no' } })).client, 'run-1', START)).toBe(false);
    expect(await startTypingRun(client(async () => Promise.reject(new Error('offline'))).client, 'run-1', START)).toBe(false);
  });
});

describe('finishing a run', () => {
  it('returns the test the database stored', async () => {
    const { client: c, rpc } = client(async () => ({ data: ROW, error: null }));
    expect(await finishTypingRun(c, 'run-1', END)).toEqual({
      clientId: 'run-1',
      playedAt: '2026-12-18T10:00:00Z',
      durationS: 60,
      variant: 'paragraphs',
      stopOnError: true,
      wpm: 41,
      rawWpm: 44,
      accuracy: 96,
      mistakes: 3,
    });
    expect(rpc).toHaveBeenCalledWith('finish_typing_run', { p_run: 'run-1', p_typed: 'The', p_keystrokes: 4, p_mistakes: 1 });
  });

  it('returns null for a refusal, a failure, or a reply that isn’t this run’s test', async () => {
    expect(await finishTypingRun(client(async () => ({ data: null, error: { message: 'time is not up' } })).client, 'run-1', END)).toBeNull();
    expect(await finishTypingRun(client(async () => Promise.reject(new Error('offline'))).client, 'run-1', END)).toBeNull();
    expect(await finishTypingRun(client(async () => ({ data: 'nope', error: null })).client, 'run-1', END)).toBeNull();
    expect(await finishTypingRun(client(async () => ({ data: { ...ROW, client_id: 'other' }, error: null })).client, 'run-1', END)).toBeNull();
  });
});
