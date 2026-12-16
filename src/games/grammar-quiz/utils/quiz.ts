import type { Attempt, PresentedQuestion, Question, QuizAction, QuizLevel, QuizState, QuizSummary, TopicResult } from '../types/quiz';
import { levelDistance, levelWindow } from './levels';
import { createRandom, shuffle } from '../../../utils/seededRandom';

export const QUESTION_COUNT = 10;

export const initialQuizState: QuizState = { phase: 'intro', attempt: null, step: 0, picks: [], startedAt: 0, finishedAt: null };

/** `count` questions for a level: from its window first, then, if that is not enough, from the nearest other levels. */
export const pickQuestions = (pool: readonly Question[], level: QuizLevel, count: number, random: () => number): Question[] => {
  const window = levelWindow(level);
  const inWindow = shuffle(pool.filter((question) => window.includes(question.level)), random);
  if (inWindow.length >= count) return inWindow.slice(0, count);
  const others = shuffle(pool.filter((question) => !window.includes(question.level)), random).sort(
    (a, b) => levelDistance(a.level, level) - levelDistance(b.level, level),
  );
  return [...inWindow, ...others].slice(0, count);
};

/** Puts the questions in a seeded order, so the same seed always gives the same attempt. */
export const makeAttempt = (questions: readonly Question[], seed: number): Attempt => ({
  seed,
  questions: shuffle(questions, createRandom(seed)),
});

/** The question with its options in the attempt's order (each question has its own stream of the seed). */
export const presentQuestion = (question: Question, seed: number, index: number): PresentedQuestion => {
  const order = shuffle(
    question.options.map((_, optionIndex) => optionIndex),
    createRandom((seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0),
  );
  return {
    question,
    options: order.map((optionIndex) => question.options[optionIndex] as string),
    correct: order.indexOf(question.correctIndex),
  };
};

export const isFinished = (state: QuizState): boolean => state.attempt !== null && state.step >= state.attempt.questions.length;

export const reduceQuiz = (state: QuizState, action: QuizAction): QuizState => {
  switch (action.type) {
    case 'loading':
      return { ...initialQuizState, phase: 'loading' };
    case 'loaded':
      return { phase: 'playing', attempt: action.attempt, step: 0, picks: [], startedAt: action.now, finishedAt: null };
    case 'pick':
      // One pick per question: the answer can't be changed once the rule is shown.
      return state.phase !== 'playing' || state.picks.length > state.step ? state : { ...state, picks: [...state.picks, action.index] };
    case 'next': {
      if (state.attempt === null || state.picks.length <= state.step || isFinished(state)) return state;
      const step = state.step + 1;
      return { ...state, step, finishedAt: step >= state.attempt.questions.length ? action.now : null };
    }
    case 'retry':
      return state.attempt === null ? state : { ...state, phase: 'playing', step: 0, picks: [], startedAt: action.now, finishedAt: null };
    case 'reset':
      return initialQuizState;
  }
};

/** The score, the time and the topics, for a finished attempt. */
export const summarize = (state: QuizState): QuizSummary => {
  const attempt = state.attempt;
  if (attempt === null) return { score: 0, total: 0, elapsedMs: 0, topics: [], missed: [] };
  const topics = new Map<string, TopicResult>();
  const missed: QuizSummary['missed'][number][] = [];
  let score = 0;
  attempt.questions.forEach((question, index) => {
    const presented = presentQuestion(question, attempt.seed, index);
    const picked = state.picks[index];
    const right = picked === presented.correct;
    if (right) score += 1;
    else if (picked !== undefined) missed.push({ presented, picked });
    const topic = topics.get(question.topic) ?? { topic: question.topic, correct: 0, total: 0 };
    topics.set(question.topic, { topic: question.topic, correct: topic.correct + (right ? 1 : 0), total: topic.total + 1 });
  });
  return {
    score,
    total: attempt.questions.length,
    elapsedMs: Math.max(0, (state.finishedAt ?? state.startedAt) - state.startedAt),
    topics: [...topics.values()],
    missed,
  };
};

/** `present-perfect` → `Present perfect`. */
export const topicLabel = (topic: string): string => {
  const words = topic.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** 83000 → `1:23`. */
export const formatDuration = (ms: number): string => {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
