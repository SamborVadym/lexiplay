import type { Stats } from '../types/stats';
import { averageWords } from '../utils/stats';
import { useI18n } from '../hooks/useI18n';

type Props = { stats: Stats };

export const StatsPanel = ({ stats }: Props) => {
  const { t } = useI18n();
  if (stats.games === 0) return null;
  const items = [
    { label: t('stats.games', { count: stats.games }), value: stats.games },
    { label: t('stats.average'), value: averageWords(stats) },
    { label: t('stats.best'), value: stats.best },
  ];
  return (
    <dl aria-label={t('stats.label')} className="grid w-full max-w-md grid-cols-3 gap-2 text-center">
      {items.map(({ label, value }) => (
        <div key={label} className="rounded-lg bg-slate-800/60 px-2 py-3">
          <dt className="text-xs text-slate-400 uppercase">{label}</dt>
          <dd className="text-2xl font-bold text-slate-100">{value}</dd>
        </div>
      ))}
    </dl>
  );
};
