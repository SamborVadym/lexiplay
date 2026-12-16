import { useCancelDuel } from '../hooks/useCancelDuel';
import { useI18n } from '../hooks/useI18n';

type Props = { id: string };

/** "Cancel duel" for a duel you made that nobody has joined, with a second click to confirm. */
export const CancelDuel = ({ id }: Props) => {
  const { t } = useI18n();
  const cancel = useCancelDuel(id);
  if (!cancel.confirming) {
    return (
      <button type="button" onClick={cancel.ask} className="btn btn-secondary rounded-lg px-4 py-2">
        {t('duel.cancel')}
      </button>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-slate-200">{t('duel.cancelSure')}</p>
      <div className="flex gap-3">
        <button type="button" disabled={cancel.busy} onClick={cancel.confirm} className="btn btn-primary rounded-lg px-4 py-2">
          {t('duel.cancelYes')}
        </button>
        <button type="button" onClick={cancel.keep} className="btn btn-secondary rounded-lg px-4 py-2">
          {t('duel.cancelNo')}
        </button>
      </div>
      {cancel.failed && (
        <p role="alert" className="text-rose-400">
          {t('duel.cancelFailed')}
        </p>
      )}
    </div>
  );
};
