import { Link } from 'react-router';
import { useDuelRecord } from '../hooks/useDuelRecord';
import { useI18n } from '../hooks/useI18n';
import { CARD_DUELS } from '../utils/duelRecord';
import { DuelList } from './DuelList';
import { DuelTotals } from './DuelTotals';
import { ButtonLink } from './Button';
import { cardClass } from '../utils/cardClass';

const QUERY = { filter: 'finished', limit: CARD_DUELS, offset: 0 } as const;

/**
 * "Your duels": won, lost and drawn, a line when duels wait for your move, the latest finished duels, and buttons to
 * start a duel or see them all. Signed in only.
 */
export const DuelsCard = () => {
  const { t } = useI18n();
  const { record, avatarOf } = useDuelRecord(QUERY);
  if (!record) return null;
  return (
    <section aria-label={t('duels.card')} className={`${cardClass('panel')} flex w-full flex-col gap-4 text-left`}>
      <h2 className="text-lg font-extrabold text-slate-100">{t('duels.card')}</h2>
      <DuelTotals record={record} />
      {record.yourMove > 0 && (
        <Link to="/duels?filter=waiting" className="rounded-2xl bg-amber-400/15 px-4 py-3 font-bold text-amber-300 hover:bg-amber-400/25">
          {t('duels.yourMove', { count: record.yourMove })}
        </Link>
      )}
      {record.items.length > 0 && <DuelList items={record.items} avatarOf={avatarOf} />}
      <div className="flex flex-wrap gap-3">
        <ButtonLink to="/word-builder?play=duel">
          {t('duels.start')}
        </ButtonLink>
        <ButtonLink to="/duels" variant="secondary">
          {t('duels.all')}
        </ButtonLink>
      </div>
    </section>
  );
};
