import { useI18n } from '../hooks/useI18n';

interface LiveStatsProps {
  remainingSeconds: number;
  wpm: number;
  accuracy: number;
}

export const LiveStats = ({ remainingSeconds, wpm, accuracy }: LiveStatsProps) => {
  const { t } = useI18n();
  return (
    <dl className="sticky top-20 z-10 flex justify-center gap-10 bg-slate-900/90 py-2 backdrop-blur-sm text-center text-2xl font-semibold text-amber-400">
      <div>
        <dt className="text-xs font-normal uppercase tracking-wide text-slate-500">{t('live.time')}</dt>
        <dd aria-label={t('live.timeLeft')}>{remainingSeconds}</dd>
      </div>
      <div>
        <dt className="text-xs font-normal uppercase tracking-wide text-slate-500">{t('live.wpm')}</dt>
        <dd aria-label={t('live.liveWpm')}>{wpm}</dd>
      </div>
      <div>
        <dt className="text-xs font-normal uppercase tracking-wide text-slate-500">{t('live.accuracy')}</dt>
        <dd aria-label={t('live.liveAccuracy')}>{accuracy}%</dd>
      </div>
    </dl>
  );
};
