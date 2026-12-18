import type { SupabaseClient } from '../types/supabase';
import { Link } from 'react-router';
import { EMAIL_MAX, PASSWORD_MAX, signInTitleKey } from '../utils/credentials';
import { PasswordHint } from './PasswordHint';
import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';
import { useSignIn } from '../hooks/useSignIn';
import { CheckEmail } from './CheckEmail';
import { Dialog } from './Dialog';
import { SignUpFields } from './SignUpFields';

const HINT_ID = 'sign-in-password-hint';
const ERROR_ID = 'sign-in-error';

type Props = { client: SupabaseClient; google: boolean; onClose: () => void };

const FIELD =
  'h-11 w-full rounded-xl bg-slate-900 px-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/60';

const LINK_BUTTON = 'btn mx-auto rounded-lg px-2 py-1 text-sm text-amber-300 underline-offset-4 hover:underline';

export const SignInDialog = ({ client, google, onClose }: Props) => {
  const { t } = useI18n();
  const { dialogRef, focusRef, handleCancel } = useDialog<HTMLInputElement>(onClose);
  const form = useSignIn(client, onClose);
  const signingUp = form.mode === 'signUp';
  const title = t(signInTitleKey(Boolean(form.sentTo), signingUp));
  return (
    <Dialog title={title} titleId="sign-in-title" dialogRef={dialogRef} onCancel={handleCancel} onClose={onClose}>
      {form.sentTo ? (
        <CheckEmail
          email={form.sentTo}
          busy={form.busy}
          resent={form.resent}
          error={form.error}
          onResend={() => void form.resend()}
          onBack={form.backToSignIn}
        />
      ) : (
        <>
          <p className="mb-5 text-slate-300">{t('auth.intro')}</p>
          {google && (
            <>
              <button
                type="button"
                onClick={() => void form.continueWithGoogle()}
                disabled={form.busy}
                className="btn h-11 w-full gap-2 rounded-full bg-slate-100 text-slate-900 disabled:opacity-60"
              >
                <span aria-hidden="true" className="font-extrabold text-sky-400">
                  G
                </span>
                {t('auth.google')}
              </button>
              <p className="my-4 text-center text-sm text-slate-400">{t('auth.or')}</p>
            </>
          )}
          <form onSubmit={form.submit} noValidate className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 font-bold">
              {t('auth.email')}
              <input
                ref={focusRef}
                type="email"
                required
                maxLength={EMAIL_MAX}
                autoComplete="email"
                aria-invalid={form.errorField === 'email'}
                aria-describedby={form.errorField === 'email' ? ERROR_ID : undefined}
                value={form.email}
                onChange={(event) => form.setEmail(event.target.value)}
                className={FIELD}
              />
            </label>
            <label className="flex flex-col gap-1 font-bold">
              {t('auth.password')}
              <input
                type="password"
                required
                maxLength={PASSWORD_MAX}
                autoComplete={signingUp ? 'new-password' : 'current-password'}
                aria-invalid={form.errorField === 'password'}
                aria-describedby={
                  [signingUp ? HINT_ID : null, form.errorField === 'password' ? ERROR_ID : null].filter(Boolean).join(' ') || undefined
                }
                value={form.password}
                onChange={(event) => form.setPassword(event.target.value)}
                className={FIELD}
              />
            </label>
            {signingUp && <PasswordHint id={HINT_ID} strength={form.strength} />}
            {signingUp && (
              <SignUpFields
                fields={form.details}
                onChange={form.changeDetail}
                errorField={form.errorField}
                errorId={ERROR_ID}
                disabled={form.busy}
              />
            )}
            {form.error && (
              <p id={ERROR_ID} role="alert" className="text-red-400">
                {t(form.error)}
              </p>
            )}
            {form.canResend && (
              <button type="button" onClick={() => void form.resend()} disabled={form.busy} className={LINK_BUTTON}>
                {t('auth.sent.resend')}
              </button>
            )}
            <button
              type="submit"
              disabled={form.busy}
              className="btn mt-1 h-11 rounded-full bg-amber-400 text-slate-900 disabled:opacity-60"
            >
              {signingUp ? t('auth.submit.signUp') : t('auth.submit.signIn')}
            </button>
            {signingUp && (
              <p className="text-sm text-slate-400">
                {t('privacy.signUp')}{' '}
                <Link to="/privacy" onClick={onClose} className="text-amber-300 underline-offset-4 hover:underline">
                  {t('privacy.more')}
                </Link>
              </p>
            )}
          </form>
          <div className="mt-4 flex">
            <button type="button" onClick={form.switchMode} className={LINK_BUTTON}>
              {signingUp ? t('auth.switch.toSignIn') : t('auth.switch.toSignUp')}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
};
