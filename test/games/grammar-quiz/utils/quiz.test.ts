import { FALLBACK_QUESTIONS } from '../../../../src/games/grammar-quiz/data/fallbackQuestions';
import type { Question, QuizState } from '../../../../src/games/grammar-quiz/types/quiz';
import { createRandom } from '../../../../src/games/grammar-quiz/utils/random';
import {
  formatDuration,
  initialQuizState,
  isFinished,
  makeAttempt,
  pickQuestions,
  presentQuestion,
  reduceQuiz,
  summarize,
  topicLabel,
} from '../../../../src/games/grammar-quiz/utils/quiz';

const attempt = makeAttempt(FALLBACK_QUESTIONS.slice(0, 3), 5);
const playing: QuizState = reduceQuiz(initialQuizState, { type: 'loaded', attempt, now: 1000 });

/** Answers every question: right ones where `rights[i]` is true. */
const play = (rights: boolean[]): QuizState =>
  rights.reduce((state, right, index) => {
    const { correct } = presentQuestion(attempt.questions[index] as Question, attempt.seed, index);
    const picked = right ? correct : (correct + 1) % 4;
    return reduceQuiz(reduceQuiz(state, { type: 'pick', index: picked }), { type: 'next', now: 5000 + index * 1000 });
  }, playing);

describe('pickQuestions', () => {
  it('takes questions of the level and the one below, without repeats', () => {
    const questions = pickQuestions(FALLBACK_QUESTIONS, 'B2', 6, createRandom(1));
    expect(questions).toHaveLength(6);
    expect(new Set(questions.map(({ id }) => id)).size).toBe(6);
    expect(questions.every(({ level }) => level === 'B1' || level === 'B2')).toBe(true);
  });

  it('tops up from the nearest levels when the window is too small', () => {
    const questions = pickQuestions(FALLBACK_QUESTIONS, 'A1', 5, createRandom(1));
    expect(questions).toHaveLength(5);
    expect(questions.slice(0, 3).every(({ level }) => level === 'A1')).toBe(true);
    expect(questions.slice(3).every(({ level }) => level === 'A2')).toBe(true);
  });
});

describe('presentQuestion', () => {
  it('is the same for the same seed, keeps all options and tracks the right one', () => {
    const question = FALLBACK_QUESTIONS[0] as Question;
    const shown = presentQuestion(question, 99, 0);
    expect(presentQuestion(question, 99, 0)).toEqual(shown);
    expect([...shown.options].sort()).toEqual([...question.options].sort());
    expect(shown.options[shown.correct]).toBe(question.options[question.correctIndex]);
  });

  it('can order the options differently for another seed', () => {
    const orders = new Set(Array.from({ length: 10 }, (_, seed) => presentQuestion(FALLBACK_QUESTIONS[0] as Question, seed, 0).options.join('|')));
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('reduceQuiz', () => {
  it('goes loading, then playing at the first question', () => {
    expect(reduceQuiz(initialQuizState, { type: 'loading' }).phase).toBe('loading');
    expect(playing).toMatchObject({ phase: 'playing', step: 0, picks: [], startedAt: 1000, finishedAt: null });
  });

  it('accepts one pick per question and moves on only after a pick', () => {
    expect(reduceQuiz(playing, { type: 'next', now: 2000 })).toBe(playing);
    const picked = reduceQuiz(playing, { type: 'pick', index: 1 });
    expect(picked.picks).toEqual([1]);
    expect(reduceQuiz(picked, { type: 'pick', index: 2 })).toBe(picked);
    expect(reduceQuiz(picked, { type: 'next', now: 2000 }).step).toBe(1);
  });

  it('ignores picks outside a quiz', () => {
    expect(reduceQuiz(initialQuizState, { type: 'pick', index: 0 })).toBe(initialQuizState);
  });

  it('finishes after the last answer and stays finished', () => {
    const done = play([true, true, true]);
    expect(isFinished(done)).toBe(true);
    expect(done.finishedAt).toBe(7000);
    expect(reduceQuiz(done, { type: 'next', now: 9000 })).toBe(done);
  });

  it('retries the same questions, and resets to the intro', () => {
    const retried = reduceQuiz(play([true, false, true]), { type: 'retry', now: 20_000 });
    expect(retried).toMatchObject({ phase: 'playing', step: 0, picks: [], startedAt: 20_000, finishedAt: null });
    expect(retried.attempt).toBe(attempt);
    expect(reduceQuiz(initialQuizState, { type: 'retry', now: 1 })).toBe(initialQuizState);
    expect(reduceQuiz(retried, { type: 'reset' })).toBe(initialQuizState);
  });
});

describe('summarize', () => {
  it('counts the score, the time, the topics and what was missed', () => {
    const summary = summarize(play([true, false, true]));
    expect(summary).toMatchObject({ score: 2, total: 3, elapsedMs: 6000 });
    expect(summary.missed).toHaveLength(1);
    expect(summary.missed[0]?.presented.question.id).toBe(attempt.questions[1]?.id);
    expect(summary.topics).toHaveLength(3);
    expect(summary.topics.reduce((sum, { correct }) => sum + correct, 0)).toBe(2);
  });

  it('is empty without an attempt', () => {
    expect(summarize(initialQuizState)).toEqual({ score: 0, total: 0, elapsedMs: 0, topics: [], missed: [] });
  });

  it('adds up questions of the same topic', () => {
    const same = makeAttempt([FALLBACK_QUESTIONS[7] as Question, { ...FALLBACK_QUESTIONS[7] as Question, id: 'x' }], 1);
    const state = reduceQuiz(initialQuizState, { type: 'loaded', attempt: same, now: 0 });
    expect(summarize(state).topics).toEqual([{ topic: 'first-conditional', correct: 0, total: 2 }]);
  });
});

describe('labels', () => {
  it('writes a topic and a duration for people', () => {
    expect(topicLabel('present-perfect')).toBe('Present perfect');
    expect(formatDuration(83_000)).toBe('1:23');
    expect(formatDuration(5000)).toBe('0:05');
  });
});
