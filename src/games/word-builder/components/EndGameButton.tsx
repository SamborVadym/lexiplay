import { EndGameDialog } from './EndGameDialog';
import { useI18n } from '../hooks/useI18n';

type Props = {
  confirming: boolean;
  onAsk: () => void;
  onConfirm: () => void;
  onCancel: () => void;
};

export const EndGameButton = ({ confirming, onAsk, onConfirm, onCancel }: Props) => {
  const { t } = useI18n();
  return (
    <>
      <button
        type="button"
        onClick={onAsk}
        className="btn btn-secondary rounded-lg px-4 py-2 text-sm font-normal"
      >
        {t('end.button')}
      </button>
      {confirming && <EndGameDialog onConfirm={onConfirm} onCancel={onCancel} />}
    </>
  );
};
