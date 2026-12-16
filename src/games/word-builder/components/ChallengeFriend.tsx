import { useCanChallenge, useChallengeFriend } from '../hooks/useChallengeFriend';
import { useI18n } from '../hooks/useI18n';

const ChallengeButton = () => {
  const { t } = useI18n();
  const friend = useChallengeFriend();
  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" disabled={friend.busy} onClick={friend.challenge} className="btn btn-secondary rounded-xl px-6 py-2">
        {t('duel.challengeFriend')}
      </button>
      {friend.failed && (
        <p role="alert" className="text-rose-400">
          {t('duel.createFailed')}
        </p>
      )}
    </div>
  );
};

/** On the start screen, signed in: makes a duel and opens it to share the link. */
export const ChallengeFriend = () => (useCanChallenge() ? <ChallengeButton /> : null);
