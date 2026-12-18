import type { CalendarDay } from '../types/daily';
import { useI18n } from '../hooks/useI18n';

type Props = { days: readonly CalendarDay[] };

const WEEKDAYS = ['weekday.mon', 'weekday.tue', 'weekday.wed', 'weekday.thu', 'weekday.fri', 'weekday.sat', 'weekday.sun'] as const;

const fillClass = ({ played, future }: CalendarDay): string => {
  if (played) return 'bg-amber-400';
  return future ? 'bg-transparent' : 'bg-slate-800';
};

const squareClass = (day: CalendarDay): string => {
  const { today } = day;
  const fill = fillClass(day);
  return `block h-5 w-5 rounded ${fill} ${today ? 'ring-2 ring-slate-100' : ''}`;
};

/** The last few weeks, one square per day: amber when the daily word was played. */
export const StreakCalendar = ({ days }: Props) => {
  const { t } = useI18n();
  if (!days.some((day) => day.played)) return null;
  const weeks = days.length / 7;
  return (
    <table className="border-separate border-spacing-1.5">
      <caption className="pb-1 text-sm text-slate-400">{t('calendar.caption', { count: weeks })}</caption>
      <thead>
        <tr>
          {WEEKDAYS.map((key) => (
            <th key={key} scope="col" abbr={t(key)} className="text-xs font-normal text-slate-400">
              {t(key)[0]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: weeks }, (_, week) => (
          <tr key={week}>
            {days.slice(week * 7, week * 7 + 7).map((day) => (
              <td
                key={day.date}
                title={day.date}
                aria-label={`${day.date}${day.played ? t('calendar.played') : ''}${day.today ? t('calendar.today') : ''}`}
                data-played={day.played}
                className="p-0"
              >
                <span className={squareClass(day)} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};
