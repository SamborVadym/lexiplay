import { useAvatarFrame } from '../../hooks/useAchievements';
import { useAvatar } from '../../hooks/useAvatar';
import { useI18n } from '../../hooks/useI18n';
import { useDisplayName } from '../../hooks/useIdentity';
import { AVATAR_INPUT_TYPES } from '../../utils/avatar';
import { Avatar } from '../Avatar';
import { ProfileSection } from './ProfileSection';
import { buttonClass } from '../../utils/buttonClass';
import { Button } from '../Button';
import { Alert } from '../Alert';

const LABEL_BUTTON = buttonClass({ variant: 'quiet', size: 'sm' });

export const PhotoSection = () => {
  const { t } = useI18n();
  const avatar = useAvatar();
  const name = useDisplayName();
  const frame = useAvatarFrame();
  return (
    <ProfileSection title={t('profile.photo')}>
      <div className="flex items-center gap-4">
        <Avatar url={avatar.url} name={name} className="size-20 shrink-0 text-2xl" frame={frame} />
        <div className="flex flex-col items-start gap-2">
          <label
            className={`${LABEL_BUTTON} has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-amber-300/60 ${avatar.busy ? 'pointer-events-none opacity-60' : ''}`}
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
            <Button size="sm" variant="danger-soft" onClick={avatar.remove} disabled={avatar.busy}>
              {t('avatar.remove')}
            </Button>
          )}
        </div>
      </div>
      {avatar.busy && <output className="mt-3 block text-sm text-slate-400">{t('avatar.busy')}</output>}
      {avatar.error && (
        <Alert className="mt-3 text-sm">
          {t(avatar.error)}
        </Alert>
      )}
      <p className="mt-3 text-sm text-slate-400">{t('avatar.hint')}</p>
    </ProfileSection>
  );
};
