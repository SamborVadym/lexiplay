import { useEffect, useState } from 'react';
import { avatarUrl } from '../lib/avatars';
import { fetchBoard } from '../lib/leaderboard';
import { useAppStore } from '../store/appStore';
import type { Board, BoardGame, BoardPeriod, BoardQuery, BoardStatus } from '../types/leaderboard';
import { BOARD_GAMES, scoreToPass } from '../utils/leaderboard';
import { useSupabase } from './useSupabase';

/** One game's board on the Statistics page: its tab and filters, and the board for them (read again on sign-in or out). */
export const useLeaderboard = (game: BoardGame) => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const filters = BOARD_GAMES[game];
  const [query, setQuery] = useState<BoardQuery>({ game, period: 'all', a: filters.a[0] ?? 0, b: filters.b[0] ?? 0 });
  const [loaded, setLoaded] = useState<{ query: BoardQuery; userId: string | null; board: Board | null } | null>(null);

  useEffect(() => {
    if (!client) return undefined;
    let current = true;
    void fetchBoard(client, query).then((board) => {
      if (current) setLoaded({ query, userId, board });
    });
    return () => {
      current = false;
    };
  }, [client, query, userId]);

  const fresh = loaded?.query === query && loaded.userId === userId;
  const board = fresh ? loaded.board : null;
  const status: BoardStatus = !fresh ? 'loading' : board ? 'ready' : 'failed';

  return {
    available: client !== null,
    query,
    filters,
    status,
    board,
    /** The photos' addresses, by place. */
    avatarOf: (path: string | null) => (client && path ? avatarUrl(client, path) : null),
    toPass: board?.me ? scoreToPass(game, board.me) : null,
    signedIn: userId !== null,
    setPeriod: (period: BoardPeriod) => setQuery((current) => ({ ...current, period })),
    setA: (a: number) => setQuery((current) => ({ ...current, a })),
    setB: (b: number) => setQuery((current) => ({ ...current, b })),
  };
};
