import type { SupabaseClient } from '@supabase/supabase-js';
import { FALLBACK_QUESTIONS } from '../data/fallbackQuestions';
import type { Question, QuizLevel, QuizQuestion, QuizReveal } from '../types/quiz';
import { QUIZ_LEVELS } from '../utils/levels';
import { pickQuestions } from '../utils/quiz';

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const count = (value: unknown): number | null => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null);

/** A question from the server (no answer), or null when it is not a usable one (so a bad row never breaks the quiz). */
export const fromRow = (row: unknown): QuizQuestion | null => {
  if (!isRecord(row)) return null;
  const { id, topic, level, prompt, options } = row;
  if (!isText(id) || !isText(topic) || !isText(prompt) || !QUIZ_LEVELS.includes(level as QuizLevel)) return null;
  if (!Array.isArray(options) || options.length < 2 || !options.every(isText) || new Set(options).size !== options.length) return null;
  return { id, topic, level: level as QuizLevel, prompt, options };
};

/** The server's reply to an answer; null when it isn't one. */
export const parseReveal = (raw: unknown): QuizReveal | null => {
  if (!isRecord(raw)) return null;
  const answer = raw['answer'];
  const explanationUk = raw['explanation_uk'];
  const explanationEn = raw['explanation_en'];
  const streak = count(raw['streak']);
  const best = count(raw['best']);
  if (!isText(answer) || !isText(explanationUk) || !isText(explanationEn) || streak === null || best === null) return null;
  return { answer, explanationUk, explanationEn, streak, best };
};

const call = async (client: SupabaseClient, name: string, args?: Record<string, unknown>): Promise<unknown> => {
  try {
    const { data, error } = await client.rpc(name, args);
    return error ? null : data;
  } catch {
    return null;
  }
};

/** Starts a run on the server (ending the player's earlier one); null when it can't. */
export const startRun = async (client: SupabaseClient): Promise<string | null> => {
  const id = await call(client, 'start_grammar_run');
  return isText(id) ? id : null;
};

/** The run's next questions for a level, without answers; null when the server can't give a full set. */
export const nextQuestions = async (client: SupabaseClient, run: string, level: QuizLevel, total: number): Promise<QuizQuestion[] | null> => {
  const data = await call(client, 'next_grammar_questions', { p_run: run, p_level: level, p_count: total });
  if (!Array.isArray(data)) return null;
  const questions = data.map(fromRow).filter((question): question is QuizQuestion => question !== null);
  return questions.length === total ? questions : null;
};

/** Checks an answer on the server; null when it couldn't be checked. */
export const answerQuestion = async (client: SupabaseClient, run: string, question: string, answer: string): Promise<QuizReveal | null> =>
  parseReveal(await call(client, 'answer_grammar', { p_run: run, p_question: question, p_answer: answer }));

/** Ends the run when the player leaves; never fails. */
export const endRun = async (client: SupabaseClient, run: string): Promise<void> => {
  await call(client, 'end_grammar_run', { p_run: run });
};

/** A set from the bundled questions, for playing without the server. */
export const localQuestions = (level: QuizLevel, total: number, random: () => number): Question[] => pickQuestions(FALLBACK_QUESTIONS, level, total, random);
