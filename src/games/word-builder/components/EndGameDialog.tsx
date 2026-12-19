import { Dialog } from '../../../components/Dialog';
import { Button } from '../../../components/Button';
import { useDialog } from '../../../hooks/useDialog';
import { useI18n } from '../hooks/useI18n';

type Props = { onConfirm: () => void; onCancel: () => void };

export const EndGameDialog = ({ onConfirm, onCancel }: Props) => {
  const { t } = useI18n();
  const { dialogRef, focusRef, handleCancel } = useDialog<HTMLButtonElement>(onCancel);
  return (
    <Dialog
      title={t('end.title')}
      titleId="end-game-title"
      describedBy="end-game-text"
      dialogRef={dialogRef}
      onCancel={handleCancel}
      onClose={onCancel}
      hideClose
    >
      <p id="end-game-text" className="text-slate-300">
        {t('end.text')}
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <Button variant="danger" onClick={onConfirm}>
          {t('end.confirm')}
        </Button>
        <Button ref={focusRef} variant="quiet" onClick={onCancel}>
          {t('end.cancel')}
        </Button>
      </div>
    </Dialog>
  );
};
