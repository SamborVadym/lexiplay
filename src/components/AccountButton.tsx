import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';
import type { Account, AuthStatus } from '../types/auth';
import { Avatar } from './Avatar';

type Props = {
  status: AuthStatus;
  account: Account | null;
  avatarUrl: string | null;
  /** For the initials when there is no photo. */
  name: string;
  onSignIn: () => void;
};

/** Signed in: the photo (or initials), leading to the profile page. Signed out: the sign-in button. */
export const AccountButton = ({ status, account, avatarUrl, name, onSignIn }: Props) => {
  const { t } = useI18n();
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
    <button type="button" onClick={onSignIn} className="btn h-11 rounded-full bg-amber-400 px-4 text-slate-900">
      {t('account.signIn')}
    </button>
  );
};
