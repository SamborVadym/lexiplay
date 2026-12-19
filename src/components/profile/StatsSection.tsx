import { useI18n } from '../../hooks/useI18n';
import { useMyStats } from '../../hooks/useMyStats';
import { ActivityGrid } from './ActivityGrid';
import { ProfileSection } from './ProfileSection';
import { SpeedChart } from './SpeedChart';
import { cardClass } from '../../utils/cardClass';

/** Your records, typing speed over the last tests, and the last 12 weeks of play. */
export const StatsSection = () => {
  const { t, language } = useI18n();
  const mine = useMyStats();
  if (!mine) return null;
  const { records, speed, activity, progress } = mine;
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
            <div key={label} className={`${cardClass('tile')} flex flex-col-reverse`}>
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

        <SpeedChart chart={speed} />
        <ActivityGrid days={activity} />
      </div>
    </ProfileSection>
  );
};
