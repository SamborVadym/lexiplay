import { useDuelRecord } from '../../hooks/useDuelRecord';
import { useI18n } from '../../hooks/useI18n';
import { DuelList } from '../DuelList';
import { ProfileSection } from './ProfileSection';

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
          <DuelList items={record.recent} avatarOf={avatarOf} />
        )}
      </div>
    </ProfileSection>
  );
};
