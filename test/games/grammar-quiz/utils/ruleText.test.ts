import type { QuizReveal } from '../../../../src/games/grammar-quiz/types/quiz';
import { ruleText } from '../../../../src/games/grammar-quiz/utils/quiz';

const reveal: QuizReveal = { answer: 'a', explanationUk: 'uk text', explanationEn: 'en text', streak: 1, best: 1 };

describe('ruleText', () => {
  it('picks the explanation language, or nothing before the reveal', () => {
    expect(ruleText(null, 'uk')).toBeNull();
    expect(ruleText(reveal, 'uk')).toBe('uk text');
    expect(ruleText(reveal, 'en')).toBe('en text');
  });
});
