import { useDuelRecord } from '../hooks/useDuelRecord';
import { useI18n } from '../hooks/useI18n';
import { duelsToShow } from '../utils/duelRecord';
import { DuelList } from './DuelList';

type Props = { limit?: number };

/** "Your duels": the duels waiting for your turn first, then the latest results. Hidden with no duels (or signed out). */
export const DuelsCard = ({ limit = 3 }: Props) => {
  const { t } = useI18n();
  const { record, avatarOf } = useDuelRecord();
  if (!record || record.recent.length === 0) return null;
  return (
    <section aria-label={t('duels.card')} className="flex w-full flex-col gap-3 rounded-3xl bg-slate-800 p-5 text-left">
      <h2 className="text-lg font-extrabold text-slate-100">{t('duels.card')}</h2>
      <p className="text-sm text-slate-400">{t('duels.hint')}</p>
      <DuelList items={duelsToShow(record.recent, limit)} avatarOf={avatarOf} />
    </section>
  );
};
