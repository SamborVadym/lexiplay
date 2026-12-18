import type { SupabaseClient } from '@supabase/supabase-js';
import { act, fireEvent, screen } from '@testing-library/react';
import { render } from '../../mocks/renderInRouter';
import { GrammarQuiz } from '../../../src/games/grammar-quiz/GrammarQuiz';
import { FALLBACK_QUESTIONS } from '../../../src/games/grammar-quiz/data/fallbackQuestions';
import { LanguageContext } from '../../../src/hooks/useI18n';
import { SupabaseContext } from '../../../src/hooks/useSupabase';

type Args = { p_run?: string; p_question?: string; p_answer?: string };

const SET = FALLBACK_QUESTIONS.slice(0, 10);

/** A server that hands out ten bundled questions (without answers) and checks answers with a streak. */
const server = (overrides: Partial<Record<string, (args: Args) => unknown>> = {}) => {
  let runs = 0;
  let streak = 0;
  let best = 0;
  const reply = (data: unknown) => (data instanceof Error ? { data: null, error: { message: data.message } } : { data, error: null });
  const handlers: Record<string, (args: Args) => unknown> = {
    start_grammar_run: () => {
      runs += 1;
      streak = 0;
      best = 0;
      return `run-${runs}`;
    },
    next_grammar_questions: () => SET.map(({ id, topic, level, prompt, options }) => ({ id, topic, level, prompt, options })),
    answer_grammar: ({ p_question, p_answer }) => {
      const question = FALLBACK_QUESTIONS.find(({ id }) => id === p_question);
      if (!question) return new Error('not the next question');
      const answer = question.options[question.correctIndex];
      streak = p_answer === answer ? streak + 1 : 0;
      best = Math.max(best, streak);
      return { correct: p_answer === answer, answer, explanation_uk: question.explanationUk, explanation_en: question.explanationEn, streak, best };
    },
    end_grammar_run: () => null,
    ...overrides,
  };
  const rpc = jest.fn(async (name: string, args: Args = {}) => reply(handlers[name]?.(args)));
  return { client: { rpc } as unknown as SupabaseClient, rpc };
};

const renderGame = (client: SupabaseClient) =>
  render(
    <LanguageContext value="en">
      <SupabaseContext value={client}>
        <GrammarQuiz />
      </SupabaseContext>
    </LanguageContext>,
  );

const current = () => FALLBACK_QUESTIONS.find(({ prompt }) => prompt === screen.getByRole('heading', { level: 2 }).textContent) as (typeof FALLBACK_QUESTIONS)[number];

const answer = async (right: boolean) => {
  const question = current();
  fireEvent.click(screen.getByRole('button', { name: question.options[right ? question.correctIndex : (question.correctIndex + 1) % 4] as string }));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1200);
  });
};

const playSet = async (wrongAt: number) => {
  await screen.findByRole('heading', { level: 2 });
  for (let step = 1; step <= 10; step += 1) {
    await answer(step !== wrongAt);
    fireEvent.click(screen.getByRole('button', { name: step === 10 ? 'See the results' : 'Next question' }));
  }
};

describe('Grammar Quiz checked on the server', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('checks each answer on the server, carries the streak into the next set, and ends the run on leaving', async () => {
    const { client, rpc } = server();
    const { unmount } = renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start the quiz' }));
    await screen.findByRole('heading', { level: 2 });
    const first = current();
    fireEvent.click(screen.getByRole('button', { name: first.options[first.correctIndex] as string }));
    expect(screen.getByText('Checking…')).toBeInTheDocument();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1200);
    });
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(screen.getByTestId('quiz-streak')).toHaveTextContent('Streak: 1 · best: 1');
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));
    for (let step = 2; step <= 10; step += 1) {
      await answer(step !== 4);
      fireEvent.click(screen.getByRole('button', { name: step === 10 ? 'See the results' : 'Next question' }));
    }
    expect(screen.getByTestId('quiz-run-streak')).toHaveTextContent('Streak: 6 · best: 6');

    fireEvent.click(screen.getByRole('button', { name: 'New questions' }));
    await playSet(0);
    expect(screen.getByTestId('quiz-run-streak')).toHaveTextContent('Streak: 16 · best: 16');
    expect(rpc.mock.calls.filter(([name]) => name === 'start_grammar_run')).toHaveLength(1);
    expect(rpc).toHaveBeenCalledWith('answer_grammar', expect.objectContaining({ p_run: 'run-1', p_question: first.id }));

    unmount();
    expect(rpc).toHaveBeenCalledWith('end_grammar_run', { p_run: 'run-1' });
  });

  it('asks to pick again when an answer can’t be checked', async () => {
    let fail = true;
    const { client } = server({
      answer_grammar: ({ p_question }) => {
        if (fail) {
          fail = false;
          return new Error('offline');
        }
        const question = FALLBACK_QUESTIONS.find(({ id }) => id === p_question) as (typeof FALLBACK_QUESTIONS)[number];
        return {
          correct: true,
          answer: question.options[question.correctIndex],
          explanation_uk: question.explanationUk,
          explanation_en: question.explanationEn,
          streak: 1,
          best: 1,
        };
      },
    });
    renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start the quiz' }));
    await screen.findByRole('heading', { level: 2 });
    await answer(true);
    expect(screen.getByRole('alert')).toHaveTextContent('Your answer couldn’t be checked. Pick again.');
    await answer(true);
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('starts a new run (and a new streak) when the old one is over', async () => {
    let calls = 0;
    const { client, rpc } = server({
      next_grammar_questions: ({ p_run }) => {
        calls += 1;
        if (p_run === 'run-1' && calls > 1) return new Error('run over');
        return SET.map(({ id, topic, level, prompt, options }) => ({ id, topic, level, prompt, options }));
      },
    });
    renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start the quiz' }));
    await playSet(0);
    fireEvent.click(screen.getByRole('button', { name: 'New questions' }));
    await screen.findByRole('heading', { level: 2 });
    expect(rpc).toHaveBeenCalledWith('next_grammar_questions', { p_run: 'run-2', p_level: 'B1', p_count: 10 });
    expect(screen.getByTestId('quiz-streak')).toHaveTextContent('Streak: 0 · best: 0');
  });

  it('plays the bundled questions, checked in the browser, when the server can’t start a run', async () => {
    const { client, rpc } = server({ start_grammar_run: () => new Error('offline') });
    renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start the quiz' }));
    await playSet(2);
    expect(screen.getByTestId('quiz-run-streak')).toHaveTextContent('Streak: 8 · best: 8');
    fireEvent.click(screen.getByRole('button', { name: 'New questions' }));
    await screen.findByRole('heading', { level: 2 });
    expect(rpc.mock.calls.filter(([name]) => name === 'start_grammar_run')).toHaveLength(1);
    expect(rpc).not.toHaveBeenCalledWith('answer_grammar', expect.anything());
  });
});
