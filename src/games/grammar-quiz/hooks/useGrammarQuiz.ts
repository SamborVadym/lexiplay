import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { useSupabase } from '../../../hooks/useSupabase';
import { useAppStore } from '../../../store/appStore';
import { loadQuestions } from '../lib/questions';
import { explanationLanguage, quizLevelFor } from '../utils/levels';
import { initialQuizState, isFinished, makeAttempt, presentQuestion, QUESTION_COUNT, reduceQuiz, summarize } from '../utils/quiz';
import { toSeed } from '../../../utils/seededRandom';

/** The quiz's state and actions: questions for the profile's level (from the database, or the bundled set), one answer per question, a summary at the end. */
export const useGrammarQuiz = () => {
  const client = useSupabase();
  const profileLevel = useAppStore((state) => state.settings.level);
  const level = quizLevelFor(profileLevel);
  const [state, dispatch] = useReducer(reduceQuiz, initialQuizState);
  const request = useRef(0);

  // A load that finishes after the person left must not start a quiz.
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const start = useCallback(async () => {
    request.current += 1;
    const id = request.current;
    dispatch({ type: 'loading' });
    const seed = toSeed(Math.random());
    const questions = await loadQuestions(client, level, QUESTION_COUNT, Math.random);
    if (id === request.current) dispatch({ type: 'loaded', attempt: makeAttempt(questions, seed), now: Date.now() });
  }, [client, level]);

  const pick = useCallback((index: number) => dispatch({ type: 'pick', index }), []);
  const next = useCallback(() => dispatch({ type: 'next', now: Date.now() }), []);
  const retrySame = useCallback(() => dispatch({ type: 'retry', now: Date.now() }), []);

  const finished = isFinished(state);
  const presented = useMemo(() => {
    const question = state.attempt?.questions[state.step];
    return state.attempt && question ? presentQuestion(question, state.attempt.seed, state.step) : null;
  }, [state.attempt, state.step]);
  const summary = useMemo(() => (finished ? summarize(state) : null), [finished, state]);

  return {
    phase: state.phase,
    level,
    explainIn: explanationLanguage(level),
    step: state.step,
    total: state.attempt?.questions.length ?? QUESTION_COUNT,
    presented,
    picked: state.picks[state.step] ?? null,
    summary,
    start,
    pick,
    next,
    retrySame,
  };
};
