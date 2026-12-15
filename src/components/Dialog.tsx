import type { ReactNode, RefObject, SyntheticEvent } from 'react';
import { useI18n } from '../hooks/useI18n';

type Props = {
  title: string;
  titleId: string;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onCancel: (event: SyntheticEvent) => void;
  onClose: () => void;
  children: ReactNode;
};

/** The frame of every modal: title, close button, content. The behaviour comes from `useDialog`. */
export const Dialog = ({ title, titleId, dialogRef, onCancel, onClose, children }: Props) => {
  const { t } = useI18n();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={onCancel}
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-3xl bg-slate-800 p-6 text-slate-100 shadow-2xl backdrop:bg-black/60"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <h2 id={titleId} className="text-xl font-extrabold">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label={t('dialog.close')} className="btn btn-icon size-9 bg-slate-700">
          <span aria-hidden="true">✕</span>
        </button>
      </div>
      {children}
    </dialog>
  );
};
