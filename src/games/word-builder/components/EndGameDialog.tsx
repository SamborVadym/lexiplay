import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';

type Props = { onConfirm: () => void; onCancel: () => void };

const button = 'btn rounded-lg px-4 py-2';

export const EndGameDialog = ({ onConfirm, onCancel }: Props) => {
  const { t } = useI18n();
  const dialog = useDialog(onCancel);
  return (
    <dialog
      ref={dialog.dialogRef}
      aria-labelledby="end-game-title"
      aria-describedby="end-game-text"
      onCancel={dialog.handleCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-slate-800 p-6 text-center shadow-xl ring-1 ring-slate-700 backdrop:bg-slate-950/70"
    >
      <h2 id="end-game-title" className="text-xl font-bold text-slate-100">
        {t('end.title')}
      </h2>
      <p id="end-game-text" className="mt-2 text-slate-300">
        {t('end.text')}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onConfirm} className={`${button} bg-rose-400 text-slate-900`}>
          {t('end.confirm')}
        </button>
        <button
          ref={dialog.cancelRef}
          type="button"
          onClick={onCancel}
          className={`${button} btn-secondary bg-slate-700`}
        >
          {t('end.cancel')}
        </button>
      </div>
    </dialog>
  );
};
