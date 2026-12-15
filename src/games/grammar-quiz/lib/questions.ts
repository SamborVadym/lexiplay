import type { SupabaseClient } from '@supabase/supabase-js';
import { FALLBACK_QUESTIONS } from '../data/fallbackQuestions';
import type { Question, QuizLevel } from '../types/quiz';
import { QUIZ_LEVELS } from '../utils/levels';
import { pickQuestions } from '../utils/quiz';

/** The database function that returns random questions for a level (see `supabase/migrations`). */
const RPC = 'random_grammar_questions';

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** A row from the database as a question, or null when it is not a usable one (so a bad row never breaks the quiz). */
export const fromRow = (row: unknown): Question | null => {
  if (typeof row !== 'object' || row === null) return null;
  const data = row as Record<string, unknown>;
  const { id, topic, level, prompt, options } = data;
  const correct = data['correct_index'];
  const explanationUk = data['explanation_uk'];
  const explanationEn = data['explanation_en'];
  if (!isText(id) || !isText(topic) || !isText(prompt) || !isText(explanationUk) || !isText(explanationEn)) return null;
  if (!QUIZ_LEVELS.includes(level as QuizLevel)) return null;
  if (!Array.isArray(options) || options.length < 2 || !options.every(isText) || new Set(options).size !== options.length) return null;
  if (typeof correct !== 'number' || !Number.isInteger(correct) || correct < 0 || correct >= options.length) return null;
  return { id, topic, level: level as QuizLevel, prompt, options, correctIndex: correct, explanationUk, explanationEn };
};

/**
 * The questions for one attempt: from the database when there is a client and it has enough, otherwise the small bundled set.
 * Never throws; a missing function, no network or too few rows just means the bundled set.
 */
export const loadQuestions = async (client: SupabaseClient | null, level: QuizLevel, count: number, random: () => number): Promise<Question[]> => {
  if (client) {
    try {
      const { data, error } = await client.rpc(RPC, { p_level: level, p_count: count });
      if (!error && Array.isArray(data)) {
        const questions = data.map(fromRow).filter((question): question is Question => question !== null);
        if (questions.length >= count) return questions.slice(0, count);
      }
    } catch {
      // Falls through to the bundled set.
    }
  }
  return pickQuestions(FALLBACK_QUESTIONS, level, count, random);
};
