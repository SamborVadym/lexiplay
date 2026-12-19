import { useEffect, useState } from 'react';
import { fetchSentenceStats } from '../lib/sentenceStats';
import { useAppStore } from '../store/appStore';
import type { SentenceStats } from '../types/sentenceStats';
import { dayStreak } from '../utils/sentenceStats';
import { useSupabase } from './useSupabase';

/** The stats with the streak of days counted when they were read. */
type Loaded = SentenceStats & { dayStreak: number };

/** The signed-in player's Sentence Builder stats for the profile; null until read, or when they can't be. */
export const useSentenceStats = (): Loaded | null => {
  const client = useSupabase();
  const userId = useAppStore((state) => state.auth.account?.id ?? null);
  const [loaded, setLoaded] = useState<{ userId: string; stats: Loaded | null } | null>(null);

  useEffect(() => {
    if (!client || !userId) return undefined;
    let current = true;
    void fetchSentenceStats(client, -new Date().getTimezoneOffset()).then((stats) => {
      if (current) setLoaded({ userId, stats: stats && { ...stats, dayStreak: dayStreak(stats.days, new Date()) } });
    });
    return () => {
      current = false;
    };
  }, [client, userId]);

  return loaded && loaded.userId === userId ? loaded.stats : null;
};
