import type { SupabaseClient } from '../../types/supabase';
import { useSignOut } from '../../hooks/useAuth';
import { useI18n } from '../../hooks/useI18n';
import { usePasswordChange } from '../../hooks/usePasswordChange';
import type { Account } from '../../types/auth';
import { PASSWORD_MAX } from '../../utils/credentials';
import { PasswordHint } from '../PasswordHint';
import { ProfileSection } from './ProfileSection';
import { Button } from '../Button';
import { Alert } from '../Alert';
import { TextInput } from '../Field';

type Props = { client: SupabaseClient; account: Account };

const HINT_ID = 'new-password-hint';
const ERROR_ID = 'new-password-error';

/** Email (read-only), a new password, and signing out. */
export const AccountSection = ({ client, account }: Props) => {
  const { t } = useI18n();
  const signOut = useSignOut();
  const form = usePasswordChange(client);
  return (
    <ProfileSection title={t('profile.account')}>
      <p className="mb-5 flex flex-col gap-1">
        <span className="font-bold">{t('profile.email')}</span>
        <span className="break-all text-slate-300">{account.email}</span>
      </p>
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-3" aria-label={t('password.title')}>
        <h3 className="font-bold">{t('password.title')}</h3>
        {/* Lets password managers file the new password under the right account. */}
        <input type="email" autoComplete="username" value={account.email} readOnly hidden />
        <label className="flex flex-col gap-1 font-bold">
          {t('password.new')}
          <TextInput
            type="password"
            required
            maxLength={PASSWORD_MAX}
            autoComplete="new-password"
            aria-invalid={form.errorField === 'password'}
            aria-describedby={[HINT_ID, form.errorField === 'password' ? ERROR_ID : null].filter(Boolean).join(' ')}
            value={form.password}
            onChange={(event) => form.setPassword(event.target.value)}
          />
        </label>
        <PasswordHint id={HINT_ID} strength={form.strength} />
        <label className="flex flex-col gap-1 font-bold">
          {t('password.repeat')}
          <TextInput
            type="password"
            required
            maxLength={PASSWORD_MAX}
            autoComplete="new-password"
            aria-invalid={form.errorField === 'repeat'}
            aria-describedby={form.errorField === 'repeat' ? ERROR_ID : undefined}
            value={form.repeat}
            onChange={(event) => form.setRepeat(event.target.value)}
          />
        </label>
        {form.error && (
          <Alert id={ERROR_ID} className="text-sm">
            {t(form.error)}
          </Alert>
        )}
        {form.done && <output className="block text-sm text-emerald-400">{t('password.done')}</output>}
        <Button type="submit" disabled={form.busy} variant="quiet" className="self-start">
          {t('password.submit')}
        </Button>
      </form>
      <Button type="button" onClick={() => void signOut()} className="mt-6 w-full sm:w-auto sm:px-8">
        {t('account.signOut')}
      </Button>
    </ProfileSection>
  );
};
