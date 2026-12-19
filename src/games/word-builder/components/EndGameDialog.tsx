import { useDialog } from '../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';

type Props = { onConfirm: () => void; onCancel: () => void };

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
        <Button variant="danger" onClick={onConfirm}>
          {t('end.confirm')}
        </Button>
        <Button ref={dialog.cancelRef} variant="quiet" onClick={onCancel}>
          {t('end.cancel')}
        </Button>
      </div>
    </dialog>
  );
};
