import { useI18n } from '../../hooks/useI18n';
import { useMyLeague } from '../../hooks/useMyLeague';
import { TIER_KEYS } from '../../utils/league';
import { ProfileSection } from './ProfileSection';
import { cardClass } from '../../utils/cardClass';

const MOVE_CLASS = { up: 'text-emerald-400', down: 'text-rose-400', stay: 'text-slate-400' } as const;

/** Your league tier history: each finished week's tier, place and points, and whether you moved up or down. */
export const LeagueSection = () => {
  const { t, language } = useI18n();
  const { league } = useMyLeague();
  if (!league || league.history.length === 0) return null;
  return (
    <ProfileSection title={t('leagueHistory.title')}>
      <ul className="flex flex-col gap-2">
        {league.history.map((week) => (
          <li key={week.week} className={`${cardClass('tile')} flex flex-wrap items-center gap-x-3`}>
            <span className="text-slate-400">{new Date(`${week.week}T12:00:00`).toLocaleDateString(language, { day: 'numeric', month: 'short' })}</span>
            <span className="flex-1 font-bold text-slate-100">{t(TIER_KEYS[week.tier])}</span>
            <span className="text-slate-300">{t('leagueHistory.place', { place: week.place, points: week.points })}</span>
            <span className={`font-bold ${MOVE_CLASS[week.move]}`}>{t(`leagueHistory.${week.move}`)}</span>
          </li>
        ))}
      </ul>
    </ProfileSection>
  );
};
