import { Link } from 'react-router';
import { useAccount } from '../hooks/useAuth';
import { useAvatarUrl } from '../hooks/useAvatar';
import { useI18n } from '../hooks/useI18n';
import { useDisplayName } from '../hooks/useIdentity';
import { useAppStore } from '../store/appStore';
import { Avatar } from './Avatar';

/** Signed in: the photo (or initials), leading to the profile page. Signed out: the sign-in button. */
export const AccountButton = () => {
  const { t } = useI18n();
  const { status, account } = useAccount();
  const avatarUrl = useAvatarUrl();
  const name = useDisplayName();
  const openDialog = useAppStore((state) => state.openDialog);
  if (status === 'loading') return <span aria-hidden="true" className="size-11 rounded-full bg-slate-800" />;
  if (status === 'signedIn' && account) {
    const label = t('account.open', { email: account.email });
    return (
      <Link to="/profile" aria-label={label} title={label} className="btn btn-icon size-11 overflow-hidden">
        <Avatar url={avatarUrl} name={name} className="size-11" />
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => openDialog('signIn')} className="btn h-11 rounded-full bg-amber-400 px-4 text-slate-900">
      {t('account.signIn')}
    </button>
  );
};
