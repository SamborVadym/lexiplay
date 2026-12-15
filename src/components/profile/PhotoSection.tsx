import type { ChangeEvent } from 'react';
import { useI18n } from '../../hooks/useI18n';
import type { MessageKey } from '../../types/i18n';
import { AVATAR_INPUT_TYPES } from '../../utils/avatar';
import { Avatar } from '../Avatar';
import { ProfileSection } from './ProfileSection';

export type AvatarControls = {
  url: string | null;
  busy: boolean;
  error: MessageKey | null;
  choose: (event: ChangeEvent<HTMLInputElement>) => void;
  remove: () => void;
};

type Props = { avatar: AvatarControls; name: string };

const SMALL_BUTTON = 'btn h-9 rounded-full px-4 text-sm';

export const PhotoSection = ({ avatar, name }: Props) => {
  const { t } = useI18n();
  return (
    <ProfileSection title={t('profile.photo')}>
      <div className="flex items-center gap-4">
        <Avatar url={avatar.url} name={name} className="size-20 shrink-0 text-2xl" />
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
            <button type="button" onClick={avatar.remove} disabled={avatar.busy} className={`${SMALL_BUTTON} text-red-400 disabled:opacity-60`}>
              {t('avatar.remove')}
            </button>
          )}
        </div>
      </div>
      {avatar.busy && <output className="mt-3 block text-sm text-slate-400">{t('avatar.busy')}</output>}
      {avatar.error && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {t(avatar.error)}
        </p>
      )}
      <p className="mt-3 text-sm text-slate-400">{t('avatar.hint')}</p>
    </ProfileSection>
  );
};
