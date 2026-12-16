import type { SupabaseClient } from '@supabase/supabase-js';
import { shuffle } from '../../../utils/seededRandom';
import { FALLBACK_TRAPS } from '../data/fallbackTraps';
import type { Trap, TrapLevel } from '../types/traps';
import { TRAP_TOPICS } from '../utils/traps';

const LEVELS: readonly TrapLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** A row from the database as a trap, or null when it is not a usable one (so a bad row never breaks the game). */
export const fromRow = (row: unknown): Trap | null => {
  if (typeof row !== 'object' || row === null) return null;
  const data = row as Record<string, unknown>;
  const { id, prompt, options } = data;
  const topic = TRAP_TOPICS.find((value) => value === data['topic']);
  const level = LEVELS.find((value) => value === data['level']);
  const correct = data['correct_index'];
  const explanationUk = data['explanation_uk'];
  const example = data['example_en'];
  if (!isText(id) || !topic || !level || !isText(prompt) || !isText(explanationUk) || !isText(example)) return null;
  if (!Array.isArray(options) || options.length < 2 || !options.every(isText) || new Set(options).size !== options.length) return null;
  if (typeof correct !== 'number' || !Number.isInteger(correct) || correct < 0 || correct >= options.length) return null;
  return { id, topic, level, prompt, options, correctIndex: correct, explanationUk, example };
};

/**
 * The traps for one round: from the database when it has enough, otherwise the small bundled set. Never throws.
 */
export const loadTraps = async (client: SupabaseClient | null, count: number, random: () => number): Promise<Trap[]> => {
  if (client) {
    try {
      const { data, error } = await client.rpc('random_traps', { p_count: count });
      if (!error && Array.isArray(data)) {
        const traps = data.map(fromRow).filter((trap): trap is Trap => trap !== null);
        if (traps.length >= count) return traps.slice(0, count);
      }
    } catch {
      // Falls through to the bundled set.
    }
  }
  return shuffle(FALLBACK_TRAPS, random).slice(0, count);
};
