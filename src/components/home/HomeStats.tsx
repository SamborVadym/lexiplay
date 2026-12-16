import { Link } from 'react-router';
import { useI18n } from '../../hooks/useI18n';
import { useMyStats } from '../../hooks/useMyStats';
import { usePlatformSummary } from '../../hooks/usePlatformSummary';
import { PlatformNumbers } from '../stats/PlatformNumbers';
import { DailyGoal } from './DailyGoal';

/** On the home page: your streak and daily goal (signed in), the platform's numbers, and a link to Statistics. */
export const HomeStats = () => {
  const { t } = useI18n();
  const summary = usePlatformSummary();
  const mine = useMyStats();
  if (!summary && !mine) return null;
  return (
    <section aria-labelledby="home-stats" className="flex flex-col gap-4 py-6">
      <h2 id="home-stats" className="text-2xl font-extrabold text-slate-100">
        {t('homeStats.title')}
      </h2>
      {mine && <DailyGoal progress={mine.progress} />}
      {summary && <PlatformNumbers summary={summary} />}
      <Link to="/stats" className="self-start font-bold text-amber-400 underline-offset-4 hover:underline">
        {t('homeStats.more')}
      </Link>
    </section>
  );
};
