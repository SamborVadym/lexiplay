import { NAME_MAX_LENGTH } from '../utils/certificate';
import type { Certificate } from '../types/certificate';

type CertificatePanelProps = Certificate;

const inputClassName =
  'w-full rounded-md border border-slate-600 bg-slate-800 px-3 py-2 text-slate-100 focus:border-amber-400 focus:outline-none';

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
}: CertificatePanelProps) => (
  <>
    <button
      ref={openButtonRef}
      type="button"
      onClick={open}
      disabled={status === 'generating'}
      className="self-start rounded-md bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300 disabled:cursor-wait disabled:opacity-60"
    >
      {!isOpen && status === 'generating' ? 'Creating PDF…' : 'Get certificate'}
    </button>
    {/* Signed in, the PDF is made straight from the profile, so its errors show here rather than in the form. */}
    {!isOpen && status === 'error' && (
      <p role="alert" className="text-sm text-rose-400">
        The PDF could not be created. Please try again.
      </p>
    )}
    {!isOpen && status === 'load-error' && (
      <p role="alert" className="text-sm text-rose-400">
        The PDF tool could not be loaded. Reload the page (Cmd+R or Ctrl+R) and try again.
      </p>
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
          <form aria-label="Certificate" onSubmit={onSubmit} className="flex flex-col gap-4">
            <h2 id="certificate-title" className="text-xl font-semibold text-amber-400">
              Get your certificate
            </h2>
            <p className="text-sm text-slate-400">
              Your name, in English letters, goes on a PDF certificate with this result. It stays
              in this browser tab and is not sent anywhere.
            </p>
            <label className="flex flex-col gap-1 text-sm text-slate-300">
              First name
              <input
                ref={firstInputRef}
                value={names.firstName}
                onChange={onFirstNameChange}
                maxLength={NAME_MAX_LENGTH}
                className={inputClassName}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-slate-300">
              Last name
              <input
                value={names.lastName}
                onChange={onLastNameChange}
                maxLength={NAME_MAX_LENGTH}
                className={inputClassName}
              />
            </label>
            {showNameHint && (
              <p className="text-sm text-amber-300">
                Please use English letters, e.g. Vadym Sambor.
              </p>
            )}
            {status === 'error' && (
              <p role="alert" className="text-sm text-rose-400">
                The PDF could not be created. Please try again.
              </p>
            )}
            {status === 'load-error' && (
              <p role="alert" className="text-sm text-rose-400">
                The PDF tool could not be loaded. Reload the page (Cmd+R or Ctrl+R) and try again.
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={close}
                className="rounded-md px-4 py-2 text-sm text-slate-400 hover:text-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="rounded-md bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === 'generating' ? 'Creating PDF…' : 'Download PDF'}
              </button>
            </div>
          </form>
        </div>
      </dialog>
    )}
  </>
);
