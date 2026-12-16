import { useI18n } from '../../hooks/useI18n';
import { useMyStats } from '../../hooks/useMyStats';
import { chartPoints } from '../../utils/activity';
import { ProfileSection } from './ProfileSection';

const SHADES = ['bg-slate-800', 'bg-emerald-900', 'bg-emerald-700', 'bg-emerald-500', 'bg-emerald-300'];
const shade = (count: number) => SHADES[Math.min(count, SHADES.length - 1)];

const CHART_WIDTH = 300;
const CHART_HEIGHT = 80;

/** Your records, typing speed over the last tests, and the last 12 weeks of play. */
export const StatsSection = () => {
  const { t, language } = useI18n();
  const mine = useMyStats();
  if (!mine) return null;
  const { records, trend, activity, progress } = mine;
  const totals = [
    { label: t('myStats.rounds'), value: records.rounds },
    { label: t('myStats.tests'), value: records.tests },
    { label: t('myStats.wordsFound'), value: records.wordsFound },
    { label: t('myStats.streak'), value: progress.streak },
  ];
  return (
    <ProfileSection title={t('myStats.title')}>
      <div className="flex flex-col gap-6">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {totals.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse rounded-2xl bg-slate-900 p-3">
              <dt className="text-sm text-slate-400">{label}</dt>
              <dd className="text-xl font-extrabold">{value.toLocaleString(language)}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-col gap-2">
          <h3 className="font-bold">{t('myStats.records')}</h3>
          {records.bestWords.length === 0 && records.bestWpm.length === 0 ? (
            <p className="text-slate-400">{t('myStats.noRecords')}</p>
          ) : (
            <ul className="flex flex-col gap-1 text-slate-300">
              {records.bestWords.map(({ minutes, words }) => (
                <li key={`w${minutes}`}>{t('myStats.bestWords', { minutes, words })}</li>
              ))}
              {records.bestWpm.map(({ seconds, wpm }) => (
                <li key={`t${seconds}`}>{t('myStats.bestWpm', { seconds, wpm })}</li>
              ))}
            </ul>
          )}
        </div>

        {trend.length > 1 && (
          <figure className="flex flex-col gap-2">
            <figcaption className="font-bold">{t('myStats.trend')}</figcaption>
            <svg
              viewBox={`-4 -4 ${CHART_WIDTH + 8} ${CHART_HEIGHT + 8}`}
              role="img"
              aria-label={t('myStats.trendLabel', { first: trend[0] ?? 0, last: trend.at(-1) ?? 0 })}
              className="h-24 w-full max-w-md"
            >
              <polyline points={chartPoints(trend, CHART_WIDTH, CHART_HEIGHT)} fill="none" stroke="currentColor" strokeWidth="3" className="text-amber-400" />
            </svg>
          </figure>
        )}

        <figure className="flex flex-col gap-2">
          <figcaption className="font-bold">{t('myStats.activity')}</figcaption>
          <p className="sr-only">{t('myStats.activityLabel', { days: activity.filter(({ count }) => count > 0).length })}</p>
          <div aria-hidden="true" className="grid w-max grid-flow-col grid-rows-7 gap-1">
            {activity.map(({ day, count }) => (
              <span key={day} title={`${day}: ${count}`} className={`size-3 rounded-sm ${shade(count)}`} />
            ))}
          </div>
        </figure>
      </div>
    </ProfileSection>
  );
};
