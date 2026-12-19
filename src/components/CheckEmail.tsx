import { useI18n } from '../hooks/useI18n';
import type { MessageKey } from '../types/i18n';
import { Button } from './Button';
import { Alert } from './Alert';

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
        <Alert>
          {t(error)}
        </Alert>
      )}
      {resent && <output className="block text-emerald-400">{t('auth.sent.resent')}</output>}
      <Button
        type="button"
        onClick={onResend}
        disabled={busy}
        variant="quiet"
        className="w-full"
      >
        {t('auth.sent.resend')}
      </Button>
      <Button type="button" onClick={onBack} className="w-full">
        {t('auth.sent.back')}
      </Button>
    </div>
  );
};
