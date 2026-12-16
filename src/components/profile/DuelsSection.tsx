import { Link } from 'react-router';
import { useDuelRecord } from '../../hooks/useDuelRecord';
import { useI18n } from '../../hooks/useI18n';
import type { DuelRecordItem } from '../../types/duelRecord';
import { duelRecordPath } from '../../utils/duelRecord';
import { Avatar } from '../Avatar';
import { ProfileSection } from './ProfileSection';

const OUTCOME_COLOUR = { won: 'text-emerald-400', lost: 'text-rose-400', draw: 'text-slate-300' } as const;

/** Word Builder duels: won, lost and drawn, and the latest duels with their result. Hidden until it is read. */
export const DuelsSection = () => {
  const { t, language } = useI18n();
  const { record, avatarOf } = useDuelRecord();
  if (!record) return null;
  const totals = [
    { label: t('duels.won'), value: record.won },
    { label: t('duels.lost'), value: record.lost },
    { label: t('duels.drawn'), value: record.drawn },
  ];
  const stateOf = (item: DuelRecordItem) =>
    item.outcome
      ? t(`duels.${item.outcome}Score`, { mine: item.mine ?? 0, theirs: item.theirs ?? 0 })
      : t(`duels.${item.status === 'done' ? 'expired' : item.status}`);

  return (
    <ProfileSection title={t('duels.title')}>
      <div className="flex flex-col gap-4">
        <dl className="grid grid-cols-3 gap-3">
          {totals.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse rounded-2xl bg-slate-900 p-3">
              <dt className="text-sm text-slate-400">{label}</dt>
              <dd className="text-xl font-extrabold">{value.toLocaleString(language)}</dd>
            </div>
          ))}
        </dl>
        {record.recent.length === 0 ? (
          <p className="text-slate-400">{t('duels.none')}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {record.recent.map((item) => (
              <li key={item.id}>
                <Link to={duelRecordPath(item.id)} className="flex items-center gap-3 rounded-2xl bg-slate-900 p-3 hover:bg-slate-700">
                  <Avatar url={avatarOf(item.opponent?.avatar ?? null)} name={item.opponent?.name ?? ''} className="h-8 w-8 text-xs" />
                  <span className="flex-1 text-slate-200">
                    {item.opponent ? t('duels.against', { name: item.opponent.name ?? t('duels.friend') }) : t('duels.noOpponent')}
                  </span>
                  <span className={`font-bold ${item.outcome ? OUTCOME_COLOUR[item.outcome] : 'text-slate-400'}`}>{stateOf(item)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ProfileSection>
  );
};
