import { NAME_MAX_LENGTH } from '../utils/certificate';
import type { Certificate } from '../hooks/useCertificate';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';
import { Alert } from '../../../components/Alert';
import { Dialog } from '../../../components/Dialog';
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
        <Dialog
          title={t('certificate.title')}
          titleId="certificate-title"
          testId="certificate-dialog"
          dialogRef={dialogRef}
          onCancel={onDialogCancel}
          onClose={close}
          onBackdropClick={onBackdropClick}
          hideClose
        >
            <form aria-label={t('certificate.form')} onSubmit={onSubmit} className="flex flex-col gap-4">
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
        </Dialog>
      )}
    </>
  );
};
