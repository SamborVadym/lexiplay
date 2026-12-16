import { useEffect, useState } from 'react';
import { avatarUrl } from '../lib/avatars';
import { fetchDailyBoard } from '../lib/dailyBoard';
import { useAppStore } from '../store/appStore';
import type { DailyBoard } from '../types/dailyBoard';
import type { BoardStatus } from '../types/leaderboard';
import { useSupabase } from './useSupabase';

/** Today's daily challenge board, its first `limit` players (read again on sign-in or out). */
export const useDailyBoard = (limit: number) => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const [loaded, setLoaded] = useState<{ userId: string | null; board: DailyBoard | null } | null>(null);

  useEffect(() => {
    if (!client) return undefined;
    let current = true;
    void fetchDailyBoard(client, limit).then((board) => {
      if (current) setLoaded({ userId, board });
    });
    return () => {
      current = false;
    };
  }, [client, limit, userId]);

  const fresh = loaded?.userId === userId;
  const board = fresh ? loaded.board : null;
  const status: BoardStatus = !fresh ? 'loading' : board ? 'ready' : 'failed';

  return {
    available: client !== null,
    status,
    board,
    avatarOf: (path: string | null) => (client && path ? avatarUrl(client, path) : null),
    signedIn: userId !== null,
  };
};
