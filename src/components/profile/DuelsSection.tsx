import { Link } from 'react-router';
import { useDuelRecord } from '../../hooks/useDuelRecord';
import { useI18n } from '../../hooks/useI18n';
import { DuelTotals } from '../DuelTotals';
import { ProfileSection } from './ProfileSection';

const QUERY = { filter: 'finished', limit: 1, offset: 0 } as const;

/** Duels (Word Builder and Memory Match): won, lost and drawn, and a link to all of them. Hidden until it is read. */
export const DuelsSection = () => {
  const { t } = useI18n();
  const { record } = useDuelRecord(QUERY);
  if (!record) return null;
  return (
    <ProfileSection title={t('duels.title')}>
      <div className="flex flex-col gap-4">
        <DuelTotals record={record} />
        <Link to="/duels" className="font-bold text-amber-300 hover:underline">
          {t('duels.all')}
        </Link>
      </div>
    </ProfileSection>
  );
};
