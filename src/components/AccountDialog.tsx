import type { ChangeEvent } from 'react';
import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';
import type { Account } from '../types/auth';
import type { MessageKey } from '../types/i18n';
import type { EnglishLevel } from '../types/learner';
import { AVATAR_INPUT_TYPES } from '../utils/avatar';
import { LEVELS, parseLevel } from '../utils/learner';
import { Avatar } from './Avatar';
import { Dialog } from './Dialog';

export type AvatarControls = {
  url: string | null;
  busy: boolean;
  error: MessageKey | null;
  choose: (event: ChangeEvent<HTMLInputElement>) => void;
  remove: () => void;
};

type Props = {
  account: Account;
  avatar: AvatarControls;
  level: EnglishLevel;
  onLevelChange: (level: EnglishLevel) => void;
  onSignOut: () => void;
  onClose: () => void;
};

const SMALL_BUTTON = 'btn h-9 rounded-full px-4 text-sm';

export const AccountDialog = ({ account, avatar, level, onLevelChange, onSignOut, onClose }: Props) => {
  const { t } = useI18n();
  const { dialogRef, focusRef, handleCancel } = useDialog<HTMLSelectElement>(onClose);
  return (
    <Dialog title={t('account.title')} titleId="account-title" dialogRef={dialogRef} onCancel={handleCancel} onClose={onClose}>
      <div className="mb-5 flex items-center gap-4">
        <Avatar url={avatar.url} name={account.email} className="size-20 shrink-0 text-2xl" />
        <div className="flex flex-col items-start gap-2">
          <label
            className={`${SMALL_BUTTON} bg-slate-700 text-slate-100 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-amber-300/60 ${avatar.busy ? 'pointer-events-none opacity-60' : ''}`}
          >
            {avatar.url ? t('avatar.change') : t('avatar.upload')}
            <input
              type="file"
              accept={AVATAR_INPUT_TYPES.join(',')}
              disabled={avatar.busy}
              onChange={avatar.choose}
              className="sr-only"
            />
          </label>
          {avatar.url && (
            <button
              type="button"
              onClick={avatar.remove}
              disabled={avatar.busy}
              className={`${SMALL_BUTTON} text-red-400 disabled:opacity-60`}
            >
              {t('avatar.remove')}
            </button>
          )}
        </div>
      </div>
      {avatar.busy && <output className="mb-3 block text-sm text-slate-400">{t('avatar.busy')}</output>}
      {avatar.error && (
        <p role="alert" className="mb-3 text-sm text-red-400">
          {t(avatar.error)}
        </p>
      )}
      <p className="mb-5 text-sm text-slate-400">{t('avatar.hint')}</p>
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
