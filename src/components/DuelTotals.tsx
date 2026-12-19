import { useI18n } from '../hooks/useI18n';
import type { DuelRecord } from '../types/duelRecord';
import { cardClass } from '../utils/cardClass';

type Props = { record: Pick<DuelRecord, 'won' | 'lost' | 'drawn'> };

/** Duels won, lost and drawn. */
export const DuelTotals = ({ record }: Props) => {
  const { t, language } = useI18n();
  const totals = [
    { label: t('duels.won'), value: record.won, colour: 'text-emerald-400' },
    { label: t('duels.lost'), value: record.lost, colour: 'text-rose-400' },
    { label: t('duels.drawn'), value: record.drawn, colour: 'text-slate-100' },
  ];
  return (
    <dl className="grid grid-cols-3 gap-3">
      {totals.map(({ label, value, colour }) => (
        <div key={label} className={`${cardClass('tile')} flex flex-col-reverse`}>
          <dt className="text-sm text-slate-400">{label}</dt>
          <dd className={`text-xl font-extrabold ${colour}`}>{value.toLocaleString(language)}</dd>
        </div>
      ))}
    </dl>
  );
};
