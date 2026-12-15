import type { SupabaseClient } from '@supabase/supabase-js';
import { fromRow, loadQuestions } from '../../../../src/games/grammar-quiz/lib/questions';

const row = (n: number) => ({
  id: `db-${n}`,
  topic: 'articles',
  level: 'A1',
  prompt: `Question ${n}`,
  options: ['a', 'b', 'c', 'd'],
  correct_index: 2,
  explanation_uk: 'Правило',
  explanation_en: 'Rule',
});

const clientWith = (result: unknown) => ({ rpc: jest.fn(() => result) }) as unknown as SupabaseClient & { rpc: jest.Mock };

describe('fromRow', () => {
  it('reads a good row', () => {
    expect(fromRow(row(1))).toEqual({
      id: 'db-1',
      topic: 'articles',
      level: 'A1',
      prompt: 'Question 1',
      options: ['a', 'b', 'c', 'd'],
      correctIndex: 2,
      explanationUk: 'Правило',
      explanationEn: 'Rule',
    });
  });

  it.each([
    ['not an object', 'text'],
    ['null', null],
    ['an empty prompt', { ...row(1), prompt: ' ' }],
    ['a missing explanation', { ...row(1), explanation_en: undefined }],
    ['an unknown level', { ...row(1), level: 'Z9' }],
    ['options that are not a list', { ...row(1), options: 'abcd' }],
    ['too few options', { ...row(1), options: ['a'] }],
    ['an empty option', { ...row(1), options: ['a', '', 'c', 'd'] }],
    ['a repeated option', { ...row(1), options: ['a', 'a', 'c', 'd'] }],
    ['a correct index out of range', { ...row(1), correct_index: 4 }],
    ['a correct index that is not a whole number', { ...row(1), correct_index: 1.5 }],
  ])('drops a row with %s', (_name, value) => {
    expect(fromRow(value)).toBeNull();
  });
});

describe('loadQuestions', () => {
  const random = () => 0.5;

  it('uses the bundled set without a client', async () => {
    const questions = await loadQuestions(null, 'B1', 10, random);
    expect(questions).toHaveLength(10);
    expect(questions[0]?.id).toMatch(/^fb-/);
  });

  it('uses the database rows when there are enough', async () => {
    const client = clientWith(Promise.resolve({ data: Array.from({ length: 12 }, (_, n) => row(n)), error: null }));
    const questions = await loadQuestions(client, 'A1', 10, random);
    expect(client.rpc).toHaveBeenCalledWith('random_grammar_questions', { p_level: 'A1', p_count: 10 });
    expect(questions).toHaveLength(10);
    expect(questions[0]?.id).toBe('db-0');
  });

  it('falls back when the database has too few good rows, an error, a thrown error or odd data', async () => {
    const few = clientWith(Promise.resolve({ data: [row(1), { bad: true }], error: null }));
    const failed = clientWith(Promise.resolve({ data: null, error: { message: 'no function' } }));
    const thrown = clientWith(Promise.reject(new Error('offline')));
    const odd = clientWith(Promise.resolve({ data: 'text', error: null }));
    for (const client of [few, failed, thrown, odd]) {
      const questions = await loadQuestions(client, 'A2', 10, random);
      expect(questions).toHaveLength(10);
      expect(questions[0]?.id).toMatch(/^fb-/);
    }
  });
});
