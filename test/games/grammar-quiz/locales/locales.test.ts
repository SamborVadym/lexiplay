import { FALLBACK_QUESTIONS } from '../../../../src/games/grammar-quiz/data/fallbackQuestions';
import { en } from '../../../../src/games/grammar-quiz/locales/en';
import { uk } from '../../../../src/games/grammar-quiz/locales/uk';
import { translate, translator } from '../../../../src/games/grammar-quiz/utils/i18n';

const placeholders = (text: string): string[] => [...(text.match(/\{\w+\}/g) ?? [])].sort();

describe('the texts', () => {
  it('have the same keys and placeholders in both languages, and none are empty', () => {
    expect(Object.keys(uk).sort()).toEqual(Object.keys(en).sort());
    (Object.keys(en) as (keyof typeof en)[]).forEach((key) => {
      expect(placeholders(uk[key] as string)).toEqual(placeholders(en[key] as string));
      expect((uk[key] as string).trim()).not.toBe('');
    });
  });

  it('fill placeholders and keep unknown ones', () => {
    expect(translate('en', 'question.progress', { current: 2, total: 10 })).toBe('Question 2 of 10');
    expect(translator('uk')('question.progress', { current: 2, total: 10 })).toBe('Запитання 2 з 10');
    expect(translate('en', 'question.progress', { current: 2 })).toBe('Question 2 of {total}');
  });
});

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
