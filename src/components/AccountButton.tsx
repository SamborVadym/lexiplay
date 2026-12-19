import { Link } from 'react-router';
import { useAvatarFrame } from '../hooks/useAchievements';
import { useAccount } from '../hooks/useAuth';
import { useAvatarUrl } from '../hooks/useAvatar';
import { useI18n } from '../hooks/useI18n';
import { useDisplayName } from '../hooks/useIdentity';
import { useAppStore } from '../store/appStore';
import { Avatar } from './Avatar';
import { Button } from './Button';

/** Signed in: the photo (or initials), leading to the profile page. Signed out: the sign-in button. */
export const AccountButton = () => {
  const { t } = useI18n();
  const { status, account } = useAccount();
  const avatarUrl = useAvatarUrl();
  const name = useDisplayName();
  const frame = useAvatarFrame();
  const openDialog = useAppStore((state) => state.openDialog);
  if (status === 'loading') return <span aria-hidden="true" className="size-11 rounded-full bg-slate-800" />;
  if (status === 'signedIn' && account) {
    const label = t('account.open', { email: account.email });
    return (
      <Link to="/profile" aria-label={label} title={label} className="btn btn-icon size-11 overflow-hidden">
        <Avatar url={avatarUrl} name={name} className="size-11" frame={frame} />
      </Link>
    );
  }
  return (
    <Button type="button" onClick={() => openDialog('signIn')}>
      {t('account.signIn')}
    </Button>
  );
};
