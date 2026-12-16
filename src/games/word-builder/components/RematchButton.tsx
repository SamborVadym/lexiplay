import { useI18n } from '../hooks/useI18n';
import { useRematch } from '../hooks/useRematch';
import type { DuelView } from '../types/duel';

/** "Rematch": the same two players on a new word. */
export const RematchButton = ({ duel }: { duel: DuelView }) => {
  const { t } = useI18n();
  const { pending, failed, exists, rematch } = useRematch(duel);
  return (
    <>
      <button type="button" disabled={pending} onClick={rematch} className="btn btn-primary rounded-xl px-8 py-3 text-xl">
        {exists ? t('duel.openRematch') : t('duel.rematch')}
      </button>
      {failed && (
        <p role="alert" className="text-rose-400">
          {t('duel.rematchFailed')}
        </p>
      )}
    </>
  );
};
