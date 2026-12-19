import { useI18n } from '../../hooks/useI18n';
import type { SpeedChart as Chart } from '../../types/stats';

type Props = { chart: Chart | null };

const DAY: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };

/** Typing speed over the last tests: a line with a dot per test, its scale, the first and last dates, and a summary. */
export const SpeedChart = ({ chart }: Props) => {
  const { t, language } = useI18n();
  const number = (value: number) => value.toLocaleString(language, { maximumFractionDigits: 1 });
  const date = (iso: string) => new Date(iso).toLocaleDateString(language, DAY);
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="font-bold">{t('myStats.trend')}</figcaption>
      {chart ? (
        <>
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
            {[
              { label: t('myStats.speedLatest'), value: chart.latest.wpm },
              { label: t('myStats.speedBest'), value: chart.best },
              { label: t('myStats.speedAverage'), value: chart.average },
            ].map(({ label, value }) => (
              <div key={label} className="flex gap-1.5">
                <dt>{label}</dt>
                <dd className="font-bold text-slate-100">{t('myStats.wpm', { value: number(value) })}</dd>
              </div>
            ))}
          </dl>
          <p className="sr-only">{t('myStats.trendLabel', { first: number(chart.first.wpm), last: number(chart.latest.wpm) })}</p>
          <div aria-hidden="true" className="grid max-w-xl grid-cols-[auto_1fr] gap-x-3 text-xs text-slate-400"
          >
            <div className="flex h-36 flex-col justify-between text-right tabular-nums">
              {chart.scale.map((value) => (
                <span key={value} className="-my-2 leading-4">
                  {number(value)}
                </span>
              ))}
            </div>
            <div className="relative h-36 border-b border-l border-slate-600">
              <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-700" />
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-700" />
              <div className="absolute inset-y-2 right-4 left-4">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                  <polyline
                    points={chart.points.map(({ x, y }) => `${x},${y}`).join(' ')}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className="text-amber-400"
                  />
                </svg>
                {chart.points.map(({ x, y, wpm, playedAt }) => (
                  <span
                    key={playedAt}
                    title={`${date(playedAt)}: ${t('myStats.wpm', { value: number(wpm) })}`}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center"
                  >
                    <span className="size-2.5 rounded-full bg-amber-400 ring-2 ring-slate-800" />
                  </span>
                ))}
                <span
                  style={{ left: '100%', top: `${chart.latest.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-7 font-bold text-slate-100"
                >
                  {number(chart.latest.wpm)}
                </span>
              </div>
            </div>
            <div className="col-start-2 mt-1 flex justify-between">
              <span>{date(chart.first.playedAt)}</span>
              <span>{date(chart.latest.playedAt)}</span>
            </div>
          </div>
        </>
      ) : (
        <p className="text-slate-400">{t('myStats.trendEmpty')}</p>
      )}
    </figure>
  );
};
