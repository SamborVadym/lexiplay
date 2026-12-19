import { useI18n } from '../../hooks/useI18n';
import type { ActivityDay } from '../../types/stats';
import { activityLevel, activityWeeks, monthStarts } from '../../utils/activity';

type Props = { days: readonly ActivityDay[] };

/** Empty day first, then busier and busier days: one hue at rising strength, so it reads the same in both themes. */
const SHADES = ['bg-slate-700/70', 'bg-emerald-500/35', 'bg-emerald-500/60', 'bg-emerald-500/85', 'bg-emerald-400'];
/** Rows that get the weekday's name (Monday, Wednesday, Friday). */
const NAMED_ROWS = [0, 2, 4];

const noon = (day: string) => new Date(`${day}T12:00:00`);
/** A Monday, to name the weekdays from. */
const weekday = (row: number) => new Date(2024, 0, 1 + row, 12);

/** The last 12 weeks, a column per week (Monday on top), with month and weekday names, a legend and a summary. */
export const ActivityGrid = ({ days }: Props) => {
  const { t, language } = useI18n();
  const weeks = activityWeeks(days);
  const months = new Set(monthStarts(weeks));
  const played = days.filter(({ count }) => count > 0);
  const results = played.reduce((sum, { count }) => sum + count, 0);
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="font-bold">{t('myStats.activity')}</figcaption>
      <p className="text-sm text-slate-400">
        {t('myStats.activityLabel', { days: played.length })} · {t('myStats.results', { count: results })}
      </p>
      <div
        aria-hidden="true"
        style={{ gridTemplateColumns: `auto repeat(${weeks.length}, minmax(0, 1fr))` }}
        className="grid max-w-sm gap-1 text-xs text-slate-400"
      >
        <span />
        {weeks.map((week, index) => (
          <span key={week.start} className="h-4 overflow-visible whitespace-nowrap">
            {months.has(index) && noon(week.start).toLocaleDateString(language, { month: 'short' })}
          </span>
        ))}
        {Array.from({ length: 7 }, (_, row) => (
          <div key={row} className="contents">
            <span className="flex items-center pr-1 leading-none">
              {NAMED_ROWS.includes(row) && weekday(row).toLocaleDateString(language, { weekday: 'short' })}
            </span>
            {weeks.map((week) => {
              const day = week.days[row];
              if (!day || day.future) return <span key={`${week.start}-${row}`} />;
              return (
                <span
                  key={day.day}
                  title={`${noon(day.day).toLocaleDateString(language, { day: 'numeric', month: 'long' })} · ${t('myStats.results', { count: day.count })}`}
                  className={`aspect-square rounded-[3px] ${SHADES[activityLevel(day.count)]}`}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex items-center gap-1 text-xs text-slate-400">
        <span className="mr-1">{t('myStats.less')}</span>
        {SHADES.map((shade) => (
          <span key={shade} className={`size-3 rounded-[3px] ${shade}`} />
        ))}
        <span className="ml-1">{t('myStats.more')}</span>
      </div>
    </figure>
  );
};
