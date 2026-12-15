import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { GrammarQuiz } from '../../../src/games/grammar-quiz/GrammarQuiz';
import { FALLBACK_QUESTIONS } from '../../../src/games/grammar-quiz/data/fallbackQuestions';
import { LanguageContext } from '../../../src/hooks/useI18n';
import { useAppStore } from '../../../src/store/appStore';
import type { Question } from '../../../src/games/grammar-quiz/types/quiz';
import type { EnglishLevel } from '../../../src/types/learner';

const renderQuiz = (language: 'en' | 'uk' = 'en') =>
  render(
    <LanguageContext value={language}>
      <GrammarQuiz />
    </LanguageContext>,
  );

const prompt = () => screen.getByRole('heading', { level: 2 }).textContent ?? '';
const question = () => FALLBACK_QUESTIONS.find((item) => item.prompt === prompt()) as Question;
const answerRight = () => fireEvent.click(screen.getByRole('button', { name: question().options[question().correctIndex] as string }));
const answerWrong = () => fireEvent.click(screen.getByRole('button', { name: question().options[(question().correctIndex + 1) % 4] as string }));
const start = async (name = 'Start the quiz') => {
  fireEvent.click(screen.getByRole('button', { name }));
  await screen.findByRole('heading', { level: 2 });
};
const finishWith = (answers: ('right' | 'wrong')[]) =>
  answers.forEach((answer, index) => {
    if (answer === 'right') answerRight();
    else answerWrong();
    fireEvent.click(screen.getByRole('button', { name: index === answers.length - 1 ? 'See the results' : 'Next question' }));
  });

const setLevel = (level: EnglishLevel) => act(() => useAppStore.getState().setLevel(level));

describe('GrammarQuiz', () => {
  afterEach(() => setLevel('beginner'));

  it('plays ten questions, shows the rule after each answer and then the results', async () => {
    setLevel('upper-intermediate');
    renderQuiz();
    expect(screen.getByRole('heading', { name: 'English Grammar Quiz' })).toBeInTheDocument();
    expect(screen.getByText('Your level: B2')).toBeInTheDocument();
    await start();
    expect(screen.getByText('Question 1 of 10')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next question' })).not.toBeInTheDocument();

    answerWrong();
    expect(screen.getByRole('status')).toHaveTextContent('Not quite. The right answer is:');
    // B2: the rule is in English
    expect(screen.getByRole('status')).toHaveTextContent(question().explanationEn);
    // an answer can't be changed
    fireEvent.click(screen.getByRole('button', { name: question().options[question().correctIndex] as string }));
    expect(screen.getByRole('status')).toHaveTextContent('Not quite');
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));

    expect(screen.getByText('Question 2 of 10')).toBeInTheDocument();
    finishWith(['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right']);

    const results = screen.getByRole('region', { name: 'Results' });
    expect(within(results).getByTestId('quiz-score')).toHaveTextContent('9 of 10 right');
    expect(within(results).getByText('Review these')).toBeInTheDocument();
    expect(within(results).getByText(/Your answer:/)).toBeInTheDocument();
  });

  it('explains the rule in Ukrainian at a low level, and says so when everything is right', async () => {
    setLevel('elementary');
    renderQuiz();
    expect(screen.getByText('Your level: A2')).toBeInTheDocument();
    await start();
    answerRight();
    expect(screen.getByRole('status')).toHaveTextContent('Correct!');
    expect(screen.getByRole('status')).toHaveTextContent(question().explanationUk);
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    finishWith(Array.from({ length: 9 }, () => 'right' as const));
    expect(screen.getByTestId('quiz-score')).toHaveTextContent('10 of 10 right');
    expect(screen.getByText('Every answer was right. Great work!')).toBeInTheDocument();
  });

  it('retries the same questions, or starts with new ones', async () => {
    setLevel('advanced');
    renderQuiz();
    await start();
    const first = prompt();
    finishWith(Array.from({ length: 10 }, () => 'wrong' as const));
    expect(screen.getByTestId('quiz-score')).toHaveTextContent('0 of 10 right');

    fireEvent.click(screen.getByRole('button', { name: 'Try the same questions again' }));
    expect(prompt()).toBe(first);
    expect(screen.getByText('Question 1 of 10')).toBeInTheDocument();
    finishWith(Array.from({ length: 10 }, () => 'right' as const));

    fireEvent.click(screen.getByRole('button', { name: 'New questions' }));
    await screen.findByRole('heading', { level: 2 });
    expect(screen.getByText('Question 1 of 10')).toBeInTheDocument();
  });

  it('is in Ukrainian when the interface is, and keeps the questions in English', async () => {
    setLevel('beginner');
    renderQuiz('uk');
    expect(screen.getByText('Твій рівень: A1')).toBeInTheDocument();
    await start('Почати тест');
    expect(screen.getByText('Запитання 1 з 10')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Варіанти відповіді' })).toBeInTheDocument();
    answerWrong();
    expect(screen.getByRole('status')).toHaveTextContent('Не зовсім. Правильна відповідь:');
    expect(screen.getByRole('button', { name: 'Наступне запитання' })).toBeInTheDocument();
  });

  it('does not start a quiz when the person leaves while the questions load', async () => {
    const { unmount } = renderQuiz();
    fireEvent.click(screen.getByRole('button', { name: 'Start the quiz' }));
    expect(screen.getByRole('button', { name: 'Loading questions…' })).toBeDisabled();
    unmount();
    await act(async () => Promise.resolve());
  });
});
