import { useI18n } from '../../hooks/useI18n';
import { useMyLeague } from '../../hooks/useMyLeague';
import { bestTier, medalOf } from '../../utils/league';
import { ProfileSection } from './ProfileSection';
import { cardClass } from '../../utils/cardClass';
import { TierBadge } from '../league/TierBadge';

const MOVE_CLASS = { up: 'text-emerald-400', down: 'text-rose-400', stay: 'text-slate-400' } as const;

/** Your league tier history: the highest league reached, then each finished week's tier, place and points, and whether you moved. */
export const LeagueSection = () => {
  const { t, language } = useI18n();
  const { league } = useMyLeague();
  if (!league || league.history.length === 0) return null;
  const best = bestTier(league);
  const medals = league.history.filter((week) => medalOf(week.place) !== null).length;
  return (
    <ProfileSection title={t('leagueHistory.title')}>
      <p className="mb-3 flex flex-wrap items-center gap-2 text-slate-300">
        {best !== null && (
          <>
            {t('leagueHistory.best')} <TierBadge tier={best} />
          </>
        )}
        <span>· {t('leagueHistory.top3', { count: medals })}</span>
      </p>
      <ul className="flex flex-col gap-2">
        {league.history.map((week) => (
          <li key={week.week} className={`${cardClass('tile')} flex flex-wrap items-center gap-x-3`}>
            <span className="text-slate-400">{new Date(`${week.week}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' })}</span>
            <span className="flex-1">
              <TierBadge tier={week.tier} />
            </span>
            <span className="text-slate-300">
              {medalOf(week.place) && <span aria-hidden="true">{medalOf(week.place)} </span>}
              {t('leagueHistory.place', { place: week.place, points: week.points })}
            </span>
            <span className={`font-bold ${MOVE_CLASS[week.move]}`}>{t(`leagueHistory.${week.move}`)}</span>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
};
