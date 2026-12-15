import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';
import type { Account } from '../types/auth';
import type { EnglishLevel } from '../types/learner';
import { LEVELS, parseLevel } from '../utils/learner';
import { Dialog } from './Dialog';

type Props = {
  account: Account;
  level: EnglishLevel;
  onLevelChange: (level: EnglishLevel) => void;
  onSignOut: () => void;
  onClose: () => void;
};

export const AccountDialog = ({ account, level, onLevelChange, onSignOut, onClose }: Props) => {
  const { t } = useI18n();
  const { dialogRef, focusRef, handleCancel } = useDialog<HTMLSelectElement>(onClose);
  return (
    <Dialog title={t('account.title')} titleId="account-title" dialogRef={dialogRef} onCancel={handleCancel} onClose={onClose}>
      <p className="mb-5 break-all text-slate-300">{t('account.signedInAs', { email: account.email })}</p>
      <label className="flex flex-col gap-1 font-bold">
        {t('account.level')}
        <select
          ref={focusRef}
          value={level}
          onChange={(event) => onLevelChange(parseLevel(event.target.value))}
          className="h-11 cursor-pointer rounded-xl bg-slate-900 px-3 text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60"
        >
          {LEVELS.map((value) => (
            <option key={value} value={value}>
              {t(`level.${value}`)}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-2 text-sm text-slate-400">{t('account.synced')}</p>
      <button type="button" onClick={onSignOut} className="btn mt-6 h-11 w-full rounded-full bg-slate-700 text-slate-100">
        {t('account.signOut')}
      </button>
    </Dialog>
  );
};
