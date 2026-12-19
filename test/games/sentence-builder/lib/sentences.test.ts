import type { SupabaseClient } from '@supabase/supabase-js';
import { checkOrder, endRun, fromRow, localSentences, nextSentences, parseReply, startRun } from '../../../../src/games/sentence-builder/lib/sentences';
import { createRandom } from '../../../../src/utils/seededRandom';

const ROW = { id: 's1', topic: 'questions', level: 'A1', tiles: ['you', 'where', 'live', 'do'], ending: '?', translation_uk: 'Де ти живеш?' };
const clientWith = (rpc: jest.Mock) => ({ rpc }) as unknown as SupabaseClient;

describe('Sentence Builder on the server', () => {
  it('reads a usable sentence and refuses a broken one', () => {
    expect(fromRow(ROW)).toEqual({ id: 's1', topic: 'questions', level: 'A1', tiles: ['you', 'where', 'live', 'do'], ending: '?', translationUk: 'Де ти живеш?' });
    expect(fromRow(null)).toBeNull();
    expect(fromRow({ ...ROW, level: 'C2' })).toBeNull();
    expect(fromRow({ ...ROW, tiles: ['two', 'words'] })).toBeNull();
    expect(fromRow({ ...ROW, tiles: ['a', '', 'c'] })).toBeNull();
    expect(fromRow({ ...ROW, ending: ';' })).toBeNull();
    expect(fromRow({ ...ROW, translation_uk: ' ' })).toBeNull();
  });

  it('reads a reply, with the answer only once the sentence is done', () => {
    expect(parseReply({ correct: false, done: false, streak: 0, best: 3 })).toEqual({ correct: false, done: false, answer: null, streak: 0, best: 3 });
    expect(parseReply({ correct: true, done: true, answer: ['a', 'b', 'c'], streak: 1, best: 3 })).toMatchObject({ answer: ['a', 'b', 'c'] });
    expect(parseReply({ correct: true, done: true, streak: 1, best: 3 })).toBeNull();
    expect(parseReply({ correct: true, done: true, answer: ['a'], streak: -1, best: 3 })).toBeNull();
    expect(parseReply({ done: true })).toBeNull();
    expect(parseReply('nope')).toBeNull();
  });

  it('starts, reads, checks and ends a run, and gives null on any failure', async () => {
    const rpc = jest.fn(async (name: string) => {
      if (name === 'start_sentence_run') return { data: 'run-1', error: null };
      if (name === 'next_sentences') return { data: [ROW], error: null };
      if (name === 'answer_sentence') return { data: { correct: false, done: false, streak: 0, best: 0 }, error: null };
      return { data: null, error: null };
    });
    const client = clientWith(rpc);
    expect(await startRun(client, true)).toBe('run-1');
    expect(rpc).toHaveBeenCalledWith('start_sentence_run', { p_practice: true });
    expect(await nextSentences(client, 'run-1', 'A1', 10)).toHaveLength(1);
    expect(await checkOrder(client, 'run-1', 's1', ['where', 'do', 'you', 'live'], 1234.6)).toMatchObject({ done: false });
    expect(rpc).toHaveBeenCalledWith('answer_sentence', { p_run: 'run-1', p_sentence: 's1', p_words: ['where', 'do', 'you', 'live'], p_ms: 1235 });
    await endRun(client, 'run-1');
    expect(rpc).toHaveBeenCalledWith('end_sentence_run', { p_run: 'run-1' });

    const failing = clientWith(jest.fn(async () => ({ data: null, error: { message: 'no' } })));
    expect(await startRun(failing, false)).toBeNull();
    expect(await nextSentences(failing, 'run-1', 'A1', 10)).toBeNull();
    const throwing = clientWith(jest.fn(async () => Promise.reject(new Error('offline'))));
    expect(await checkOrder(throwing, 'run-1', 's1', ['a'], 0)).toBeNull();
    // A set with a broken row, or an empty one, is not used.
    expect(await nextSentences(clientWith(jest.fn(async () => ({ data: [ROW, { id: 'bad' }], error: null }))), 'run-1', 'A1', 10)).toBeNull();
    expect(await nextSentences(clientWith(jest.fn(async () => ({ data: [], error: null }))), 'run-1', 'A1', 10)).toBeNull();
  });

  it('picks a bundled set for a level', () => {
    expect(localSentences('B2', 4, createRandom(3)).every(({ level }) => level === 'B1' || level === 'B2')).toBe(true);
  });
});
