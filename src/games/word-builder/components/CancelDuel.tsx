import { useCancelDuel } from '../hooks/useCancelDuel';
import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';
import { Alert } from '../../../components/Alert';

type Props = { id: string };

/** "Cancel duel" for a duel you made that nobody has joined, with a second click to confirm. */
export const CancelDuel = ({ id }: Props) => {
  const { t } = useI18n();
  const cancel = useCancelDuel(id);
  if (!cancel.confirming) {
    return (
      <Button type="button" onClick={cancel.ask} variant="secondary">
        {t('duel.cancel')}
      </Button>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-slate-200">{t('duel.cancelSure')}</p>
      <div className="flex gap-3">
        <Button type="button" disabled={cancel.busy} onClick={cancel.confirm}>
          {t('duel.cancelYes')}
        </Button>
        <Button type="button" onClick={cancel.keep} variant="secondary">
          {t('duel.cancelNo')}
        </Button>
      </div>
      {cancel.failed && (
        <Alert>
          {t('duel.cancelFailed')}
        </Alert>
      )}
    </div>
  );
};
