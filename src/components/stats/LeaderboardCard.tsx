import { Link } from 'react-router';
import { useI18n } from '../../hooks/useI18n';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import type { BoardGame } from '../../types/leaderboard';
import { BOARD_PERIODS } from '../../utils/leaderboard';
import { Avatar } from '../Avatar';

type Props = { game: BoardGame };

const chip = (active: boolean) =>
  `rounded-full px-3 py-1 text-sm font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60 ${
    active ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
  }`;

/** One game's leaderboard: period tabs, filters, the top players, your place and a button to climb. */
export const LeaderboardCard = ({ game }: Props) => {
  const { t } = useI18n();
  const board = useLeaderboard(game);
  const { query, filters } = board;
  const me = board.board?.me ?? null;
  const above = me && board.toPass !== null ? me.place - 1 : null;
  const titleId = `board-${game}`;

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4 rounded-3xl bg-slate-900/60 p-5 ring-1 ring-slate-800">
      <h2 id={titleId} className="text-xl font-extrabold text-slate-100">
        {t(`stats.board.${game}`)}
      </h2>

      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{t('stats.periods')}</legend>
        {BOARD_PERIODS.map((period) => (
          <button key={period} type="button" aria-pressed={query.period === period} onClick={() => board.setPeriod(period)} className={chip(query.period === period)}>
            {t(`stats.period.${period}`)}
          </button>
        ))}
      </fieldset>

      <div className="flex flex-wrap gap-4 text-sm text-slate-300">
        <label className="flex items-center gap-2">
          {t(`stats.filter.${game}.a`)}
          <select value={query.a} onChange={(event) => board.setA(Number(event.target.value))} className="rounded-lg bg-slate-800 px-2 py-1">
            {filters.a.map((value) => (
              <option key={value} value={value}>
                {t(`stats.filter.${game}.aValue`, { value })}
              </option>
            ))}
          </select>
        </label>
        {game === 'word-builder' && (
          <label className="flex items-center gap-2">
            {t('stats.filter.word-builder.b')}
            <select value={query.b} onChange={(event) => board.setB(Number(event.target.value))} className="rounded-lg bg-slate-800 px-2 py-1">
              {filters.b.map((value) => (
                <option key={value} value={value}>
                  {t('stats.filter.word-builder.bValue', { value })}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {board.status === 'loading' && <output className="text-slate-400">{t('stats.loading')}</output>}
      {board.status === 'failed' && (
        <p role="alert" className="text-rose-400">
          {t('stats.failed')}
        </p>
      )}
      {board.board && board.board.top.length === 0 && <p className="text-slate-400">{t('stats.empty')}</p>}
      {board.board && board.board.top.length > 0 && (
        <ol className="flex flex-col gap-1">
          {board.board.top.map((entry) => (
            <li
              key={entry.place}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 ${entry.me ? 'bg-amber-400/15 ring-1 ring-amber-400/40' : ''}`}
            >
              <span className="w-8 text-right font-extrabold text-slate-400">#{entry.place}</span>
              <Avatar url={board.avatarOf(entry.avatar)} name={entry.name ?? ''} className="h-8 w-8 text-xs" />
              <span className="flex-1 truncate text-slate-100">
                {entry.name ?? t('stats.player')}
                {entry.me && <span className="text-amber-400"> ({t('stats.you')})</span>}
              </span>
              <span className="font-bold text-slate-200">{t(`stats.score.${game}`, { score: entry.score })}</span>
            </li>
          ))}
        </ol>
      )}

      {board.board && (
        <div className="flex flex-col gap-3 border-t border-slate-800 pt-3" data-testid={`my-rank-${game}`}>
          {me ? (
            <p className="text-slate-200">
              <strong>{t('stats.rank', { place: me.place, total: board.board.total })}</strong>
              {me.change !== null && me.change > 0 && <span className="text-emerald-400"> · {t('stats.rankUp', { count: me.change })}</span>}
              {me.change !== null && me.change < 0 && <span className="text-rose-400"> · {t('stats.rankDown', { count: -me.change })}</span>}
            </p>
          ) : (
            <p className="text-slate-400">{board.signedIn ? t('stats.noResult') : t('stats.signIn')}</p>
          )}
          <Link to={filters.path} className="btn-primary self-start rounded-2xl px-5 py-3 font-extrabold">
            {me && above !== null
              ? t('stats.climb', { count: board.toPass ?? 0, place: above })
              : me
                ? t('stats.climbTop')
                : t('stats.climbStart')}
          </Link>
        </div>
      )}
    </section>
  );
};
