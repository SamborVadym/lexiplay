import type { SupabaseClient } from '@supabase/supabase-js';
import { FALLBACK_QUESTIONS } from '../../../../src/games/grammar-quiz/data/fallbackQuestions';
import { answerQuestion, endRun, fromRow, localQuestions, nextQuestions, parseReveal, startRun } from '../../../../src/games/grammar-quiz/lib/questions';

const ROW = { id: 'q1', topic: 'articles', level: 'A1', prompt: 'I have ___ apple.', options: ['a', 'an', 'the', 'two'] };
const REVEAL = { correct: true, answer: 'an', explanation_uk: 'Перед голосним — an.', explanation_en: 'Use an before a vowel sound.', streak: 3, best: 5 };

const client = (reply: (name: string, args: unknown) => Promise<unknown>) => {
  const rpc = jest.fn(reply);
  return { client: { rpc } as unknown as SupabaseClient, rpc };
};
const ok = (data: unknown) => async () => ({ data, error: null });

describe('questions from the server', () => {
  it('reads a question without its answer, and nothing broken', () => {
    expect(fromRow({ ...ROW, correct_index: 1 })).toEqual(ROW);
    expect(fromRow({ ...ROW, level: 'Z9' })).toBeNull();
    expect(fromRow({ ...ROW, options: ['a', 'a', 'the', 'two'] })).toBeNull();
    expect(fromRow({ ...ROW, options: 'an' })).toBeNull();
    expect(fromRow({ ...ROW, options: ['a'] })).toBeNull();
    expect(fromRow({ ...ROW, options: ['a', '', 'the', 'two'] })).toBeNull();
    expect(fromRow({ ...ROW, prompt: ' ' })).toBeNull();
    expect(fromRow('text')).toBeNull();
    expect(fromRow(null)).toBeNull();
  });

  it('reads the reply to an answer', () => {
    expect(parseReveal(REVEAL)).toEqual({
      answer: 'an',
      explanationUk: 'Перед голосним — an.',
      explanationEn: 'Use an before a vowel sound.',
      streak: 3,
      best: 5,
    });
    expect(parseReveal({ ...REVEAL, streak: -1 })).toBeNull();
    expect(parseReveal({ ...REVEAL, answer: '' })).toBeNull();
    expect(parseReveal({ ...REVEAL, explanation_en: undefined })).toBeNull();
    expect(parseReveal('x')).toBeNull();
  });

  it('starts a run, takes a full set, checks answers and ends the run', async () => {
    const rows = Array.from({ length: 10 }, (_, index) => ({ ...ROW, id: `q${index}` }));
    expect(await startRun(client(ok('run-1')).client)).toBe('run-1');
    expect(await startRun(client(ok(null)).client)).toBeNull();
    const set = client(ok(rows));
    expect(await nextQuestions(set.client, 'run-1', 'B1', 10)).toHaveLength(10);
    expect(set.rpc).toHaveBeenCalledWith('next_grammar_questions', { p_run: 'run-1', p_level: 'B1', p_count: 10 });
    expect(await nextQuestions(client(ok(rows.slice(0, 3))).client, 'run-1', 'B1', 10)).toBeNull();
    expect(await nextQuestions(client(ok(null)).client, 'run-1', 'B1', 10)).toBeNull();
    const answer = client(ok(REVEAL));
    expect(await answerQuestion(answer.client, 'run-1', 'q1', 'an')).toMatchObject({ streak: 3 });
    expect(answer.rpc).toHaveBeenCalledWith('answer_grammar', { p_run: 'run-1', p_question: 'q1', p_answer: 'an' });
    expect(await answerQuestion(client(async () => ({ data: null, error: { message: 'too fast' } })).client, 'run-1', 'q1', 'an')).toBeNull();
    const end = client(async () => Promise.reject(new Error('offline')));
    await expect(endRun(end.client, 'run-1')).resolves.toBeUndefined();
    expect(end.rpc).toHaveBeenCalledWith('end_grammar_run', { p_run: 'run-1' });
  });

  it('makes a set from the bundled questions', () => {
    const bundled = new Set(FALLBACK_QUESTIONS.map(({ id }) => id));
    const questions = localQuestions('B1', 10, Math.random);
    expect(questions).toHaveLength(10);
    expect(questions.every(({ id }) => bundled.has(id))).toBe(true);
  });
});
