import { EndGameDialog } from './EndGameDialog';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';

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
      <Button onClick={onAsk} variant="secondary">
        {t('end.button')}
      </Button>
      {confirming && <EndGameDialog onConfirm={onConfirm} onCancel={onCancel} />}
    </>
  );
};
