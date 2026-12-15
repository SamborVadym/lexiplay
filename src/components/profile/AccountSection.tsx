import type { SupabaseClient } from '@supabase/supabase-js';
import { useSignOut } from '../../hooks/useAuth';
import { useI18n } from '../../hooks/useI18n';
import { usePasswordChange } from '../../hooks/usePasswordChange';
import type { Account } from '../../types/auth';
import { ProfileSection } from './ProfileSection';

type Props = { client: SupabaseClient; account: Account };

const FIELD =
  'h-11 w-full rounded-xl bg-slate-900 px-3 font-normal text-slate-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60';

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
      <form onSubmit={form.submit} className="flex flex-col gap-3" aria-label={t('password.title')}>
        <h3 className="font-bold">{t('password.title')}</h3>
        {/* Lets password managers file the new password under the right account. */}
        <input type="email" autoComplete="username" value={account.email} readOnly hidden />
        <label className="flex flex-col gap-1 font-bold">
          {t('password.new')}
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => form.setPassword(event.target.value)}
            className={FIELD}
          />
        </label>
        <label className="flex flex-col gap-1 font-bold">
          {t('password.repeat')}
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={form.repeat}
            onChange={(event) => form.setRepeat(event.target.value)}
            className={FIELD}
          />
        </label>
        {form.error && (
          <p role="alert" className="text-sm text-red-400">
            {t(form.error)}
          </p>
        )}
        {form.done && <output className="block text-sm text-emerald-400">{t('password.done')}</output>}
        <button type="submit" disabled={form.busy} className="btn h-11 self-start rounded-full bg-slate-700 px-5 text-slate-100 disabled:opacity-60">
          {t('password.submit')}
        </button>
      </form>
      <button type="button" onClick={() => void signOut()} className="btn mt-6 h-11 w-full rounded-full bg-amber-400 text-slate-900 sm:w-auto sm:px-8">
        {t('account.signOut')}
      </button>
    </ProfileSection>
  );
};
