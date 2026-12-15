import { useI18n } from '../../hooks/useI18n';
import { useRoleChoice } from '../../hooks/useRole';
import { RolePicker } from '../role/RolePicker';
import { ProfileSection } from './ProfileSection';

/** The role, changeable at any time (it unlocks nothing yet). */
export const RoleSection = () => {
  const { t } = useI18n();
  const choice = useRoleChoice();
  return (
    <ProfileSection title={t('role.title')}>
      <RolePicker legend={t('role.question')} value={choice.role} onChange={(role) => void choice.choose(role)} disabled={choice.busy} />
      {choice.saved && <output className="mt-3 block text-sm text-emerald-400">{t('profile.saved')}</output>}
      {choice.failed && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {t('role.saveFailed')}
        </p>
      )}
    </ProfileSection>
  );
};
