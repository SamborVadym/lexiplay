import { useI18n } from '../hooks/useI18n';
import type { MessageKey } from '../types/i18n';

type Props = {
  email: string;
  busy: boolean;
  resent: boolean;
  error: MessageKey | null;
  onResend: () => void;
  onBack: () => void;
};

/** What the sign-in dialog shows once the confirmation link has been emailed. */
export const CheckEmail = ({ email, busy, resent, error, onResend, onBack }: Props) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <span aria-hidden="true" className="text-5xl">
        ✉️
      </span>
      <p className="text-slate-100">
        {t('auth.sent.text')} <strong className="break-all">{email}</strong>
      </p>
      <ol className="w-full list-decimal space-y-1 rounded-2xl bg-slate-900 py-3 pr-4 pl-9 text-left text-slate-300">
        <li>{t('auth.sent.step1')}</li>
        <li>{t('auth.sent.step2')}</li>
        <li>{t('auth.sent.step3')}</li>
      </ol>
      <p className="text-sm text-slate-400">{t('auth.sent.spam')}</p>
      {error && (
        <p role="alert" className="text-red-400">
          {t(error)}
        </p>
      )}
      {resent && <output className="block text-emerald-400">{t('auth.sent.resent')}</output>}
      <button
        type="button"
        onClick={onResend}
        disabled={busy}
        className="btn h-11 w-full rounded-full bg-slate-700 text-slate-100 disabled:opacity-60"
      >
        {t('auth.sent.resend')}
      </button>
      <button type="button" onClick={onBack} className="btn h-11 w-full rounded-full bg-amber-400 text-slate-900">
        {t('auth.sent.back')}
      </button>
    </div>
  );
};
