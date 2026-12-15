import { useI18n } from '../hooks/useI18n';
import type { Account, AuthStatus } from '../types/auth';

type Props = { status: AuthStatus; account: Account | null; onSignIn: () => void; onOpenAccount: () => void };

export const AccountButton = ({ status, account, onSignIn, onOpenAccount }: Props) => {
  const { t } = useI18n();
  if (status === 'loading') return <span aria-hidden="true" className="size-11 rounded-full bg-slate-800" />;
  if (status === 'signedIn' && account) {
    const label = t('account.open', { email: account.email });
    return (
      <button type="button" onClick={onOpenAccount} aria-label={label} title={label} className="btn btn-icon size-11 uppercase">
        <span aria-hidden="true">{account.email.charAt(0) || '👤'}</span>
      </button>
    );
  }
  return (
    <button type="button" onClick={onSignIn} className="btn h-11 rounded-full bg-amber-400 px-4 text-slate-900">
      {t('account.signIn')}
    </button>
  );
};
