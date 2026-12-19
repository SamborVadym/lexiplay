import { useI18n } from '../../hooks/useI18n';
import type { LeagueTier } from '../../types/league';
import { ALL_TIERS, TIER_KEYS } from '../../utils/league';

/** One colour per league, lowest first, like Duolingo's shields. */
const TIER_CLASS: Readonly<Record<LeagueTier, string>> = {
  0: 'bg-amber-800 text-amber-100',
  1: 'bg-slate-400 text-slate-900',
  2: 'bg-amber-400 text-amber-950',
  3: 'bg-sky-500 text-sky-950',
  4: 'bg-rose-500 text-rose-950',
  5: 'bg-emerald-500 text-emerald-950',
  6: 'bg-violet-500 text-violet-950',
  7: 'bg-pink-200 text-pink-950',
  8: 'bg-slate-950 text-slate-100 ring-1 ring-slate-500',
  9: 'bg-cyan-300 text-cyan-950',
};

/** "🛡 Ruby": a league's name on its colour. */
export const TierBadge = ({ tier }: { tier: LeagueTier }) => {
  const { t } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-bold ${TIER_CLASS[tier]}`}>
      <span aria-hidden="true">🛡</span>
      {t(TIER_KEYS[tier])}
    </span>
  );
};

/** The ten leagues in a row, as on Duolingo: the ones passed are coloured, the current one is big, the ones above are dim. */
export const TierLadder = ({ tier }: { tier: LeagueTier }) => {
  const { t } = useI18n();
  return (
    <ol aria-label={t('league.ladder')} className="flex flex-wrap items-center gap-1.5">
      {ALL_TIERS.map((step) => (
        <li
          key={step}
          title={t(TIER_KEYS[step])}
          aria-current={step === tier ? 'step' : undefined}
          className={`grid place-items-center rounded-full ${step === tier ? 'size-8 text-base' : 'size-5 text-[0.6rem]'} ${step > tier ? 'bg-slate-700 text-slate-500' : TIER_CLASS[step]}`}
        >
          <span aria-hidden="true">🛡</span>
          <span className="sr-only">{t(TIER_KEYS[step])}</span>
        </li>
      ))}
    </ol>
  );
};
