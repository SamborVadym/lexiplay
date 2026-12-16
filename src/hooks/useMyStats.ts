import { useAppStore } from '../store/appStore';
import { activityDays, dailyProgress, personalRecords, speedTrend } from '../utils/activity';

/**
 * The signed-in player's streak, daily goal, records and charts, from the account's results in the store (at most a
 * few hundred rows, so it is simply computed on each render). Null when signed out or not loaded yet.
 */
export const useMyStats = (now: () => Date = () => new Date()) => {
  const rounds = useAppStore((state) => state.rounds);
  const tests = useAppStore((state) => state.tests);
  if (!rounds || !tests) return null;
  const today = now();
  const all = [...rounds, ...tests];
  return {
    progress: dailyProgress(all, today),
    records: personalRecords(rounds, tests),
    activity: activityDays(all, today),
    trend: speedTrend(tests),
  };
};
