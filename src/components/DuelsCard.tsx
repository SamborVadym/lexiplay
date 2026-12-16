import { Link } from 'react-router';
import { useDuelRecord } from '../hooks/useDuelRecord';
import { useI18n } from '../hooks/useI18n';
import { CARD_DUELS } from '../utils/duelRecord';
import { DuelList } from './DuelList';
import { DuelTotals } from './DuelTotals';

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
    <section aria-label={t('duels.card')} className="flex w-full flex-col gap-4 rounded-3xl bg-slate-800 p-5 text-left">
      <h2 className="text-lg font-extrabold text-slate-100">{t('duels.card')}</h2>
      <DuelTotals record={record} />
      {record.yourMove > 0 && (
        <Link to="/duels?filter=waiting" className="rounded-2xl bg-amber-400/15 px-4 py-3 font-bold text-amber-300 hover:bg-amber-400/25">
          {t('duels.yourMove', { count: record.yourMove })}
        </Link>
      )}
      {record.items.length > 0 && <DuelList items={record.items} avatarOf={avatarOf} />}
      <div className="flex flex-wrap gap-3">
        <Link to="/word-builder?play=duel" className="btn btn-primary rounded-2xl px-5 py-3 font-extrabold">
          {t('duels.start')}
        </Link>
        <Link to="/duels" className="btn btn-secondary rounded-2xl px-5 py-3 font-bold">
          {t('duels.all')}
        </Link>
      </div>
    </section>
  );
};
