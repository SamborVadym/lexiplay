import type { SupabaseClient } from '@supabase/supabase-js';
import { act, render as rtlRender, fireEvent, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { SentenceBuilder } from '../../../src/games/sentence-builder/SentenceBuilder';
import { FALLBACK_SENTENCES } from '../../../src/games/sentence-builder/data/fallbackSentences';
import type { BankSentence } from '../../../src/games/sentence-builder/types/sentences';
import { LanguageContext } from '../../../src/hooks/useI18n';
import { SupabaseContext } from '../../../src/hooks/useSupabase';
import { useAppStore } from '../../../src/store/appStore';

type Args = { p_run?: string; p_sentence?: string; p_words?: string[]; p_practice?: boolean; p_ms?: number };

const SET = FALLBACK_SENTENCES.slice(0, 10);
const TRICKY = FALLBACK_SENTENCES.slice(10, 12);
const row = ({ id, topic, level, tiles, ending, translationUk }: BankSentence) => ({ id, topic, level, tiles: [...tiles].reverse(), ending, translation_uk: translationUk });

/** A server that hands out bundled sentences (shuffled, no order) and checks them with two tries and a streak. */
const server = (overrides: Partial<Record<string, (args: Args) => unknown>> = {}) => {
  let runs = 0;
  let streak = 0;
  let best = 0;
  let tries = 0;
  const practiceRuns = new Set<string>();
  const reply = (data: unknown) => (data instanceof Error ? { data: null, error: { message: data.message } } : { data, error: null });
  const handlers: Record<string, (args: Args) => unknown> = {
    start_sentence_run: ({ p_practice }) => {
      runs += 1;
      streak = 0;
      best = 0;
      if (p_practice) practiceRuns.add(`run-${runs}`);
      return `run-${runs}`;
    },
    next_sentences: ({ p_run }) => (practiceRuns.has(p_run as string) ? TRICKY : SET).map(row),
    answer_sentence: ({ p_sentence, p_words }) => {
      const sentence = FALLBACK_SENTENCES.find(({ id }) => id === p_sentence) as BankSentence;
      const right = sentence.answers.includes((p_words ?? []).join(' '));
      if (!right && tries === 0) {
        tries = 1;
        streak = 0;
        return { correct: false, done: false, streak: 0, best };
      }
      streak = right && tries === 0 ? streak + 1 : 0;
      best = Math.max(best, streak);
      tries = 0;
      return { correct: right, done: true, first_try: right, answer: right ? p_words : sentence.tiles, streak, best };
    },
    end_sentence_run: () => null,
    ...overrides,
  };
  const rpc = jest.fn(async (name: string, args: Args = {}) => reply(handlers[name]?.(args)));
  return { client: { rpc } as unknown as SupabaseClient, rpc };
};

const renderGame = (client: SupabaseClient, path = '/sentence-builder') => {
  const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>;
  return rtlRender(
    <LanguageContext value="en">
      <SupabaseContext value={client}>
        <SentenceBuilder />
      </SupabaseContext>
    </LanguageContext>,
    { wrapper },
  );
};

const pool = () => screen.getByTestId('pool');
const sorted = (words: readonly string[]) => [...words].sort().join(' ');
const current = (): BankSentence => {
  const words = sorted(within(pool()).getAllByRole('button').map((button) => button.textContent ?? ''));
  return FALLBACK_SENTENCES.find(({ tiles }) => sorted(tiles) === words) as BankSentence;
};
const build = (words: readonly string[]) => words.forEach((word) => fireEvent.click(within(pool()).getAllByRole('button', { name: word })[0] as HTMLElement));
const checkAndWait = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Check' }));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(1200);
  });
};
const solve = async (right: boolean) => {
  const sentence = current();
  build(right ? sentence.tiles : [...sentence.tiles].reverse());
  await checkAndWait();
  if (!right) await checkAndWait();
  fireEvent.click(screen.getByRole('button', { name: /Next sentence|See the results/ }));
};
const playSet = async (count: number, wrongAt = 0) => {
  await screen.findByTestId('pool');
  for (let step = 1; step <= count; step += 1) await solve(step !== wrongAt);
};
const signIn = () => act(() => useAppStore.getState().setAuth('signedIn', { id: 'u1', email: 'me@example.com' }));

describe('Sentence Builder checked on the server', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    act(() => useAppStore.getState().setLevel('beginner'));
  });
  afterEach(() => jest.useRealTimers());

  it('checks each order on the server, carries the streak into the next set, and ends the run on leaving', async () => {
    const { client, rpc } = server();
    const { unmount } = renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start building' }));
    await screen.findByTestId('pool');
    const first = current();
    build(first.tiles);
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Checking…')).toBeInTheDocument();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1200);
    });
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('answer_sentence', expect.objectContaining({ p_run: 'run-1', p_sentence: first.id, p_words: [...first.tiles], p_ms: expect.any(Number) }));
    fireEvent.click(screen.getByRole('button', { name: 'Next sentence' }));
    for (let step = 2; step <= 10; step += 1) await solve(step !== 4);
    expect(screen.getByTestId('builder-run-streak')).toHaveTextContent('Streak: 6 · best: 6');
    // Signed out: no practice.
    expect(screen.queryByRole('button', { name: 'Practise my tricky sentences' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'New sentences' }));
    await playSet(10);
    expect(screen.getByTestId('builder-run-streak')).toHaveTextContent('Streak: 16 · best: 16');
    expect(rpc.mock.calls.filter(([name]) => name === 'start_sentence_run')).toEqual([['start_sentence_run', { p_practice: false }]]);
    expect(rpc).toHaveBeenCalledWith('next_sentences', { p_run: 'run-1', p_level: 'A1', p_count: 10 });

    unmount();
    expect(rpc).toHaveBeenCalledWith('end_sentence_run', { p_run: 'run-1' });
  });

  it('asks to check again when an order can’t be checked', async () => {
    let fail = true;
    const { client } = server({
      answer_sentence: (args) => {
        if (fail) {
          fail = false;
          return new Error('offline');
        }
        return { correct: true, done: true, first_try: true, answer: args.p_words, streak: 1, best: 1 };
      },
    });
    renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start building' }));
    await screen.findByTestId('pool');
    build(current().tiles);
    await checkAndWait();
    expect(screen.getByRole('alert')).toHaveTextContent('Your sentence couldn’t be checked. Try again.');
    await checkAndWait();
    expect(screen.getByText('Correct!')).toBeInTheDocument();
  });

  it('lets a signed-in player practise their tricky sentences from the results, then go back to new ones', async () => {
    signIn();
    const { client, rpc } = server();
    renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start building' }));
    await playSet(10, 3);
    fireEvent.click(screen.getByRole('button', { name: 'Practise my tricky sentences' }));
    await screen.findByText(/Practice: your tricky sentences/);
    expect(rpc).toHaveBeenCalledWith('start_sentence_run', { p_practice: true });
    expect(screen.getByText('Sentence 1 of 2 · Practice: your tricky sentences')).toBeInTheDocument();
    await playSet(2);
    expect(screen.getByText(/Practice done/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'New sentences' }));
    await screen.findByText('Sentence 1 of 10');
    expect(rpc).toHaveBeenLastCalledWith('next_sentences', { p_run: 'run-3', p_level: 'A1', p_count: 10 });
  });

  it('starts practising at once from the profile’s link, or plays a plain set when there is nothing to practise', async () => {
    signIn();
    const { client, rpc } = server();
    const { unmount } = renderGame(client, '/sentence-builder?practice=1');
    await screen.findByText('Sentence 1 of 2 · Practice: your tricky sentences');
    unmount();

    const empty = server({ next_sentences: ({ p_run }) => (p_run === 'run-1' ? [] : SET.map(row)) });
    renderGame(empty.client, '/sentence-builder?practice=1');
    await screen.findByText('Sentence 1 of 10');
    expect(empty.rpc).toHaveBeenCalledWith('start_sentence_run', { p_practice: false });
    expect(rpc).toHaveBeenCalledWith('start_sentence_run', { p_practice: true });
  });

  it('starts a new run (and a new streak) when the old one is over', async () => {
    let calls = 0;
    const { client, rpc } = server({
      next_sentences: ({ p_run }) => {
        calls += 1;
        if (p_run === 'run-1' && calls > 1) return new Error('run over');
        return SET.map(row);
      },
    });
    renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start building' }));
    await playSet(10);
    fireEvent.click(screen.getByRole('button', { name: 'New sentences' }));
    await screen.findByText('Sentence 1 of 10');
    expect(rpc).toHaveBeenCalledWith('next_sentences', { p_run: 'run-2', p_level: 'A1', p_count: 10 });
    expect(screen.getByTestId('builder-streak')).toHaveTextContent('Streak: 0 · best: 0');
  });

  it('plays the bundled sentences, checked in the browser, when the server can’t start a run', async () => {
    signIn();
    const { client, rpc } = server({ start_sentence_run: () => new Error('offline') });
    renderGame(client);
    fireEvent.click(screen.getByRole('button', { name: 'Start building' }));
    await screen.findByTestId('pool');
    build(current().tiles);
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalledWith('answer_sentence', expect.anything());
  });
});
