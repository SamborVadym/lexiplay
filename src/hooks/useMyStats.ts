import { useAppStore } from '../store/appStore';
import { useMyTotals } from './useMyTotals';
import { activityDays, dailyProgress, personalRecords, speedChart } from '../utils/activity';

/**
 * The signed-in player's streak, daily goal, records and charts, from the account's results in the store (at most a
 * few hundred rows, so it is simply computed on each render). The totals and records come from the database, which
 * counts every result, when it can be read. Null when signed out or not loaded yet.
 */
export const useMyStats = (now: () => Date = () => new Date()) => {
  const rounds = useAppStore((state) => state.rounds);
  const tests = useAppStore((state) => state.tests);
  const totals = useMyTotals();
  const goal = useAppStore((state) => state.settings.dailyGoal);
  if (!rounds || !tests) return null;
  const today = now();
  const all = [...rounds, ...tests];
  return {
    progress: dailyProgress(all, today, goal),
    records: totals ?? personalRecords(rounds, tests),
    activity: activityDays(all, today),
    speed: speedChart(tests),
  };
};
