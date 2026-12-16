import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';
import { useMyLeague } from '../hooks/useMyLeague';
import type { LeagueZone } from '../types/league';
import { daysLeft, TIER_KEYS, zoneOf } from '../utils/league';
import { Avatar } from './Avatar';

type Props = { id: string };

const ZONE_CLASS: Readonly<Record<LeagueZone, string>> = {
  up: 'border-l-4 border-emerald-400',
  down: 'border-l-4 border-rose-400',
  stay: 'border-l-4 border-transparent',
};

/** "Silver league · #8 of 30": your weekly group, the zones that move up and down, and what it takes to climb. Signed in only. */
export const LeagueCard = ({ id }: Props) => {
  const { t, language } = useI18n();
  const { league, avatarOf } = useMyLeague();
  if (!league) return null;
  const titleId = `league-${id}`;
  const days = daysLeft(league.endsAt);

  return (
    <section aria-labelledby={titleId} className="flex w-full flex-col gap-3 rounded-3xl bg-slate-800 p-5">
      <h2 id={titleId} className="text-lg font-extrabold text-slate-100">
        {league.tier === null ? t('league.title') : t('league.tierTitle', { tier: t(TIER_KEYS[league.tier]) })}
        {league.place !== null && league.size !== null && (
          <span className="font-normal text-slate-400"> · {t('league.place', { place: league.place, size: league.size })}</span>
        )}
      </h2>
      <p className="text-slate-300">
        {t('league.points', { count: league.points })} · {t('league.daysLeft', { count: days })}
      </p>

      {league.tier === null ? (
        <p className="text-slate-400">{league.hidden ? t('league.hidden') : t('league.join')}</p>
      ) : (
        <>
          <p className="text-sm text-slate-400">{t('league.rules', { up: league.promote, down: league.demote })}</p>
          <ol className="flex flex-col gap-1">
            {league.group.map((entry) => (
              <li
                key={entry.place}
                className={`flex items-center gap-3 rounded-xl px-3 py-1.5 ${ZONE_CLASS[zoneOf(entry.place, league)]} ${entry.me ? 'bg-slate-700' : 'bg-slate-900'}`}
              >
                <span className="w-6 text-right font-bold text-slate-400">{entry.place}</span>
                <Avatar url={avatarOf(entry.avatar)} name={entry.name ?? ''} className="h-7 w-7 text-xs" />
                <span className="flex-1 text-slate-200">{entry.me ? t('league.you') : (entry.name ?? t('league.player'))}</span>
                <span className="font-bold text-slate-100">{entry.points.toLocaleString(language)}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      <Link to="/word-builder" className="btn btn-primary self-start rounded-2xl px-5 py-3 font-extrabold">
        {league.toPromotion !== null
          ? t('league.climb', { count: league.toPromotion })
          : league.tier !== null && league.place !== null && zoneOf(league.place, league) === 'up'
            ? t('league.keep')
            : t('league.play')}
      </Link>
    </section>
  );
};
