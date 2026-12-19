import type { SupabaseClient } from '@supabase/supabase-js';
import { answerPicture, endRun, fromRow, parseReply, startRun } from '../../../../src/games/picture-match/lib/pictures';

const picture = (id: number) => ({ id, emoji: '🐱', options: ['cat', 'dog', 'cow'] });
const clientWith = (rpc: jest.Mock) => ({ rpc }) as unknown as SupabaseClient;

describe('pictures from the server', () => {
  it('takes only usable pictures', () => {
    expect(fromRow(picture(1))).toEqual(picture(1));
    expect(fromRow(null)).toBeNull();
    expect(fromRow({ ...picture(1), id: 1.5 })).toBeNull();
    expect(fromRow({ ...picture(1), emoji: '' })).toBeNull();
    expect(fromRow({ ...picture(1), options: ['cat', 'dog'] })).toBeNull();
    expect(fromRow({ ...picture(1), options: ['cat', 'cat', 'dog'] })).toBeNull();
  });

  it('reads a tap’s reply', () => {
    expect(parseReply({ correct: false })).toEqual({ correct: false });
    expect(parseReply({ correct: true, word: 'cat', uk: 'кіт', first_try: true })).toEqual({ correct: true, word: 'cat', uk: 'кіт', firstTry: true });
    expect(parseReply({ correct: true, word: 'cat', uk: 'кіт' })).toBeNull();
    expect(parseReply({ correct: 'yes' })).toBeNull();
    expect(parseReply(null)).toBeNull();
  });

  it('starts a round for a group (null for all) and needs all ten pictures', async () => {
    const pictures = Array.from({ length: 10 }, (_, index) => picture(index + 1));
    const rpc = jest.fn(async () => ({ data: { run: 'r1', pictures }, error: null }));
    expect(await startRun(clientWith(rpc), 'all')).toEqual({ run: 'r1', pictures });
    expect(rpc).toHaveBeenCalledWith('start_picture_run', { p_category: null });
    await startRun(clientWith(rpc), 'food');
    expect(rpc).toHaveBeenLastCalledWith('start_picture_run', { p_category: 'food' });
    const short = jest.fn(async () => ({ data: { run: 'r1', pictures: pictures.slice(1) }, error: null }));
    expect(await startRun(clientWith(short), 'all')).toBeNull();
    const broken = jest.fn(async () => ({ data: 'nope', error: null }));
    expect(await startRun(clientWith(broken), 'all')).toBeNull();
  });

  it('checks a tap and ends a round, never throwing', async () => {
    const rpc = jest.fn(async () => ({ data: { correct: false }, error: null }));
    expect(await answerPicture(clientWith(rpc), 'r1', 3, 'dog')).toEqual({ correct: false });
    expect(rpc).toHaveBeenCalledWith('answer_picture', { p_run: 'r1', p_picture: 3, p_answer: 'dog' });
    const failing = jest.fn(async () => ({ data: null, error: { message: 'no' } }));
    expect(await answerPicture(clientWith(failing), 'r1', 3, 'dog')).toBeNull();
    const throwing = jest.fn(async () => {
      throw new Error('offline');
    });
    await expect(endRun(clientWith(throwing), 'r1')).resolves.toBeUndefined();
  });
});
