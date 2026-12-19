import { NAME_MAX_LENGTH } from '../utils/certificate';
import type { Certificate } from '../hooks/useCertificate';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';
import { Alert } from '../../../components/Alert';
import { TextInput } from '../../../components/Field';

type CertificatePanelProps = Certificate;

export const CertificatePanel = ({
  isOpen,
  showNameHint,
  names,
  status,
  canSubmit,
  openButtonRef,
  firstInputRef,
  dialogRef,
  open,
  close,
  onDialogCancel,
  onBackdropClick,
  onFirstNameChange,
  onLastNameChange,
  onSubmit,
}: CertificatePanelProps) => {
  const { t } = useI18n();
  return (
    <>
      <Button
        ref={openButtonRef}
        type="button"
        onClick={open}
        disabled={status === 'generating'}
        className="self-start"
      >
        {!isOpen && status === 'generating' ? t('certificate.creating') : t('certificate.open')}
      </Button>
      {/* Signed in, the PDF is made straight from the profile, so its errors show here rather than in the form. */}
      {!isOpen && status === 'error' && (
        <Alert className="text-sm">
          {t('certificate.error')}
        </Alert>
      )}
      {!isOpen && status === 'load-error' && (
        <Alert className="text-sm">
          {t('certificate.loadError')}
        </Alert>
      )}
      {isOpen && (
        // The backdrop only closes on click; keyboard users close with Esc (the cancel event) or Cancel.
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <dialog
          ref={dialogRef}
          data-testid="certificate-dialog"
          aria-labelledby="certificate-title"
          onCancel={onDialogCancel}
          onClick={onBackdropClick}
          className="m-auto w-full max-w-md rounded-xl bg-slate-800 p-0 text-slate-200 shadow-2xl ring-1 ring-slate-700 backdrop:bg-slate-950/70 backdrop:backdrop-blur-sm"
        >
          <div className="p-6">
            <form aria-label={t('certificate.form')} onSubmit={onSubmit} className="flex flex-col gap-4">
              <h2 id="certificate-title" className="text-xl font-semibold text-amber-400">
                {t('certificate.title')}
              </h2>
              <p className="text-sm text-slate-400">
                {t('certificate.text')}
              </p>
              <label className="flex flex-col gap-1 text-sm text-slate-300">
                {t('certificate.firstName')}
                <TextInput
                  tone="raised"
                  ref={firstInputRef}
                  value={names.firstName}
                  onChange={onFirstNameChange}
                  maxLength={NAME_MAX_LENGTH}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm text-slate-300">
                {t('certificate.lastName')}
                <TextInput
                  tone="raised"
                  value={names.lastName}
                  onChange={onLastNameChange}
                  maxLength={NAME_MAX_LENGTH}
                />
              </label>
              {showNameHint && (
                <p className="text-sm text-amber-300">
                  {t('certificate.nameHint')}
                </p>
              )}
              {status === 'error' && (
                <Alert className="text-sm">
                  {t('certificate.error')}
                </Alert>
              )}
              {status === 'load-error' && (
                <Alert className="text-sm">
                  {t('certificate.loadError')}
                </Alert>
              )}
              <div className="flex justify-end gap-3">
                <Button variant="secondary" onClick={close}>
                  {t('certificate.cancel')}
                </Button>
                <Button type="submit" disabled={!canSubmit}>
                  {status === 'generating' ? t('certificate.creating') : t('certificate.download')}
                </Button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </>
  );
};
