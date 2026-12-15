import { FALLBACK_QUESTIONS } from '../../../../src/games/grammar-quiz/data/fallbackQuestions';

describe('the bundled questions', () => {
  it('are well formed: one correct option, distinct options, both explanations, unique ids and prompts', () => {
    expect(new Set(FALLBACK_QUESTIONS.map(({ id }) => id)).size).toBe(FALLBACK_QUESTIONS.length);
    expect(new Set(FALLBACK_QUESTIONS.map(({ prompt }) => prompt)).size).toBe(FALLBACK_QUESTIONS.length);
    FALLBACK_QUESTIONS.forEach((question) => {
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
      expect(question.correctIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctIndex).toBeLessThan(4);
      expect(question.prompt).toContain('___');
      expect(question.explanationEn.trim()).not.toBe('');
      expect(question.explanationUk).toMatch(/[а-яіїєґ]/i);
    });
  });
});
