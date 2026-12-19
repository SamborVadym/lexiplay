import { useDialog } from '../../hooks/useDialog';
import { useI18n } from '../../hooks/useI18n';
import { useRoleChoice } from '../../hooks/useRole';
import { DEFAULT_ROLE, ROLES } from '../../utils/role';
import { Dialog } from '../Dialog';
import { ROLE_ICONS } from './RolePicker';
import { Alert } from '../Alert';

/**
 * Asked once, of accounts made before roles existed. Picking a role saves it; closing keeps the default (student) and
 * saves that, so the question doesn't come back. It can be changed on the profile page.
 */
export const RoleQuestion = () => {
  const { t } = useI18n();
  const choice = useRoleChoice();
  const close = () => void choice.choose(DEFAULT_ROLE);
  const { dialogRef, handleCancel } = useDialog(close);
  return (
    <Dialog title={t('role.ask.title')} titleId="role-question-title" dialogRef={dialogRef} onCancel={handleCancel} onClose={close}>
      <p className="mb-4 text-slate-300">{t('role.ask.text')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {ROLES.map((role) => (
          <button
            key={role}
            type="button"
            disabled={choice.busy}
            onClick={() => void choice.choose(role)}
            className="btn flex-col items-start gap-1 rounded-2xl bg-slate-900 p-4 text-left disabled:opacity-60"
          >
            <span className="font-bold">
              <span aria-hidden="true">{ROLE_ICONS[role]} </span>
              {t(`role.${role}`)}
            </span>
            <span className="text-sm font-normal text-slate-400">{t(`role.${role}.hint`)}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-slate-400">{t('role.ask.later')}</p>
      {choice.failed && (
        <Alert className="mt-3 text-sm">
          {t('role.saveFailed')}
        </Alert>
      )}
    </Dialog>
  );
};
