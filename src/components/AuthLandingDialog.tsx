import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';
import type { AuthLanding } from '../types/auth';
import type { MessageKey } from '../types/i18n';
import { Dialog } from './Dialog';

type Props = { landing: AuthLanding; onSignIn: () => void; onClose: () => void };

const TEXTS: Readonly<Record<AuthLanding, { title: MessageKey; text: MessageKey; icon: string }>> = {
  confirmed: { title: 'auth.landing.confirmed.title', text: 'auth.landing.confirmed.text', icon: '🎉' },
  linkExpired: { title: 'auth.landing.expired.title', text: 'auth.landing.expired.text', icon: '⌛' },
  linkFailed: { title: 'auth.landing.failed.title', text: 'auth.landing.failed.text', icon: '⚠️' },
};

/** Shown once after coming back from an emailed link: confirmed and signed in, or the link didn't work. */
export const AuthLandingDialog = ({ landing, onSignIn, onClose }: Props) => {
  const { t } = useI18n();
  const { dialogRef, focusRef, handleCancel } = useDialog<HTMLButtonElement>(onClose);
  const { title, text, icon } = TEXTS[landing];
  return (
    <Dialog title={t(title)} titleId="auth-landing-title" dialogRef={dialogRef} onCancel={handleCancel} onClose={onClose}>
      <div className="flex flex-col items-center gap-4 text-center">
        <span aria-hidden="true" className="text-5xl">
          {icon}
        </span>
        <p className="text-slate-300">{t(text)}</p>
        {landing === 'confirmed' ? (
          <button ref={focusRef} type="button" onClick={onClose} className="btn h-11 w-full rounded-full bg-amber-400 text-slate-900">
            {t('auth.landing.ok')}
          </button>
        ) : (
          <button ref={focusRef} type="button" onClick={onSignIn} className="btn h-11 w-full rounded-full bg-amber-400 text-slate-900">
            {t('auth.landing.signIn')}
          </button>
        )}
      </div>
    </Dialog>
  );
};
