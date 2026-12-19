import { useI18n } from '../../hooks/useI18n';
import type { DailyProgress } from '../../types/stats';
import { cardClass } from '../../utils/cardClass';

type Props = { progress: DailyProgress };

/** The streak of days played and today's progress toward the daily goal. */
export const DailyGoal = ({ progress }: Props) => {
  const { t } = useI18n();
  const done = Math.min(progress.today, progress.goal);
  return (
    <div className={`${cardClass('soft')} flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6`}>
      <p className="text-slate-200">
        <span aria-hidden="true">🔥 </span>
        {t('daily.streak', { count: progress.streak })}
      </p>
      <div className="flex flex-1 flex-col gap-1">
        <span className="text-sm text-slate-300">
          {done >= progress.goal ? t('daily.goalDone') : t('daily.goal', { done, goal: progress.goal })}
        </span>
        <progress value={done} max={progress.goal} aria-label={t('daily.goalLabel')} className="h-2 w-full accent-amber-400" />
      </div>
      {!progress.playedToday && progress.streak > 0 && <p className="text-sm text-amber-400">{t('daily.keep')}</p>}
    </div>
  );
};
