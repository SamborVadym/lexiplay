import type { SupabaseClient } from '@supabase/supabase-js';
import type { Board, BoardQuery } from '../types/leaderboard';
import { parseBoard } from '../utils/leaderboard';

export const BOARD_SIZE = 10;

/** One board from the database's public `leaderboard` function; null when it can't be read. */
export const fetchBoard = async (client: SupabaseClient, { game, period, a, b }: BoardQuery): Promise<Board | null> => {
  try {
    const { data, error } = await client.rpc('leaderboard', { p_game: game, p_period: period, p_a: a, p_b: b, p_limit: BOARD_SIZE });
    return error ? null : parseBoard(data);
  } catch {
    return null;
  }
};
