import type { DailyStatus } from '../types/daily';
import type { Stats } from '../types/stats';
import { StatsPanel } from './StatsPanel';
import { StreakCalendar } from './StreakCalendar';
import { useI18n } from '../hooks/useI18n';

type Props = {
  minutes: number;
  minLength: number;
  daily?: DailyStatus | undefined;
  stats?: Stats | undefined;
  onStart: () => void;
  onStartDaily?: (() => void) | undefined;
  /** A round is being loaded from the database. */
  starting?: boolean;
  /** No round could be loaded (no connection and no bundled words). */
  startFailed?: boolean;
};

const buttonClass = 'btn rounded-xl px-8 py-3 text-xl';

export const StartScreen = ({ minutes, minLength, daily, stats, onStart, onStartDaily, starting = false, startFailed = false }: Props) => {
  const { t } = useI18n();
  return (
    <section className="flex flex-col items-center gap-6 text-center">
      <p className="max-w-md text-lg text-slate-300">
        {t('start.intro', { minutes: t('minutes', { count: minutes }) })}
      </p>
      <ul className="list-inside list-disc text-left text-slate-400">
        <li>{t('start.ruleWords', { letters: t('letters', { count: minLength }) })}</li>
        <li>{t('start.ruleLetters')}</li>
        <li>{t('start.ruleOnce')}</li>
        <li>{t('start.ruleInput')}</li>
      </ul>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onStart} disabled={starting} className={`${buttonClass} btn-primary`}>
          {t('start.start')}
        </button>
        {onStartDaily && (
          <button type="button" onClick={onStartDaily} disabled={starting} className={`${buttonClass} btn-secondary`}>
            {t('start.daily')}
          </button>
        )}
      </div>
      {starting && <output className="text-slate-400">{t('start.loadingRound')}</output>}
      {startFailed && (
        <p role="alert" className="text-rose-400">
          {t('start.roundError')}
        </p>
      )}
      {daily && (
        <p className="text-slate-400" data-testid="daily-status">
          {t('start.dailyInfo')}{' '}
          {daily.playedToday ? `${t('start.dailyDone')} ` : ''}
          {t('start.dailyStreak')} <strong className="text-amber-400">{daily.streak}</strong>{' '}
          {t('unit.days', { count: daily.streak })}
        </p>
      )}
      {daily && <StreakCalendar days={daily.calendar} />}
      {stats && <StatsPanel stats={stats} />}
    </section>
  );
};
