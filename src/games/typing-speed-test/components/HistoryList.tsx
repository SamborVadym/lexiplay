import { useI18n } from '../hooks/useI18n';
import { formatTime } from '../utils/format';
import { variantLabel } from '../utils/text';
import type { TestResult } from '../types/results';

interface HistoryListProps {
  history: readonly TestResult[];
  best: TestResult | null;
}

export const HistoryList = ({ history, best }: HistoryListProps) => {
  const { t } = useI18n();

  if (history.length === 0) {
    return null;
  }

  return (
    <section aria-label={t('history.label')} className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-slate-200">{t('history.title')}</h2>
      {best && (
        <p className="text-sm text-slate-400">
          {t('history.best')}{' '}
          <span className="font-semibold text-amber-400">{t('unit.wpm', { count: best.wpm })}</span>{' '}
          {t('history.bestAccuracy', { accuracy: best.accuracy })}
        </p>
      )}
      <table className="w-full text-left text-sm text-slate-300">
        <thead className="text-xs uppercase text-slate-500">
          <tr>
            <th className="py-1 pr-3">{t('history.colTime')}</th>
            <th className="py-1 pr-3">{t('history.colWpm')}</th>
            <th className="py-1 pr-3">{t('history.colAccuracy')}</th>
            <th className="py-1 pr-3">{t('history.colMode')}</th>
          </tr>
        </thead>
        <tbody>
          {history.map((result) => (
            <tr
              key={result.finishedAt}
              className={result === best ? 'text-amber-300' : undefined}
            >
              <td className="py-1 pr-3">{formatTime(result.finishedAt)}</td>
              <td className="py-1 pr-3">{result.wpm}</td>
              <td className="py-1 pr-3">{result.accuracy}%</td>
              <td className="py-1 pr-3">
                {variantLabel(result.variant, t)}, {t('unit.seconds', { count: result.duration })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};
