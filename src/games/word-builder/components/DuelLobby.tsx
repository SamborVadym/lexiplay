import { Link } from 'react-router';
import { Avatar } from '../../../components/Avatar';
import { useDuel } from '../hooks/useDuel';
import { useI18n } from '../hooks/useI18n';
import { inviteTools, otherPlayer, personName, waitingKey, winnerPerson } from '../utils/duel';
import { CancelDuel } from './CancelDuel';
import { HomeButton } from '../../../components/HomeButton';
import { DuelResult } from './DuelResult';
import { DuelInvite } from './DuelInvite';
import { GuestPlay } from './GuestPlay';
import { InviteByName } from './InviteByName';

const OUTCOME_KEY = {
  me: 'duel.won',
  them: 'duel.lost',
  draw: 'duel.draw',
  creator: 'duel.over',
  opponent: 'duel.over',
  none: 'duel.over',
} as const;

type Props = {
  id: string;
  /** Starts (or resumes) the player's turn. */
  onPlay: (id: string) => void;
  starting: boolean;
  startFailed: boolean;
};

const button = 'btn btn-primary rounded-xl px-8 py-3 text-xl';

/** A duel's page before and between turns: who challenges whom, the player's turn, waiting, and the outcome. */
export const DuelLobby = ({ id, onPlay, starting, startFailed }: Props) => {
  const { t } = useI18n();
  const lobby = useDuel(id);
  const { duel, stage } = lobby;
  const other = duel ? otherPlayer(duel) : null;
  const otherName = personName(other, t);
  const tools = duel && stage ? inviteTools(duel, stage) : 'none';
  const waitingText = t(waitingKey(stage ?? 'done', duel?.invited ?? null), { name: duel?.invited ? personName(duel.invited, t) : otherName });

  return (
    <section aria-labelledby="duel-title" className="flex w-full max-w-md flex-col items-center gap-5 text-center">
      <h2 id="duel-title" className="text-2xl font-bold text-slate-100">
        {t('duel.title')}
      </h2>
      {!lobby.available && <p className="text-slate-400">{t('duel.unavailable')}</p>}
      {lobby.loading && <output className="text-slate-400">{t('duel.loading')}</output>}
      {lobby.missing && <p className="text-slate-400">{t('duel.missing')}</p>}
      {lobby.failed && (
        <p role="alert" className="text-rose-400">
          {t('duel.failed')}
        </p>
      )}

      {duel && (
        <div className="flex items-center gap-3">
          <Avatar url={lobby.avatarOf(duel.creator.avatar)} name={duel.creator.name ?? ''} className="h-10 w-10 text-sm" />
          <p className="text-slate-200">
            {duel.me === 'creator' ? t('duel.youChallenge') : t('duel.challengesYou', { name: personName(duel.creator, t) })}
          </p>
        </div>
      )}

      {stage === 'signIn' && (
        <>
          <p className="text-slate-300">{t('duel.signInText')}</p>
          <GuestPlay />
          <p className="text-slate-400">{t('duel.guest.or')}</p>
          <button type="button" onClick={lobby.signIn} className="btn btn-secondary rounded-xl px-6 py-2">
            {t('duel.signIn')}
          </button>
        </>
      )}
      {stage === 'reserved' && <p className="text-slate-400">{t('duel.reserved')}</p>}
      {stage === 'taken' && <p className="text-slate-400">{t('duel.taken')}</p>}
      {stage === 'expired' && <p className="text-slate-400">{t('duel.expired')}</p>}

      {(stage === 'play' || stage === 'resume') && duel && (
        <>
          <p className="text-slate-300">{t('duel.rules')}</p>
          <button type="button" disabled={starting} onClick={() => onPlay(duel.id)} className={button}>
            {stage === 'resume' ? t('duel.resume') : t('duel.play')}
          </button>
          {startFailed && (
            <p role="alert" className="text-rose-400">
              {t('duel.startFailed')}
            </p>
          )}
        </>
      )}

      {(stage === 'waitingJoin' || stage === 'waitingTurn') && duel?.mine && (
        <>
          <p className="text-slate-200" data-testid="duel-waiting">
            {t('duel.yourScore', { count: duel.mine.score ?? 0 })}{' '}
            {waitingText}
          </p>
          <DuelResult duel={duel} avatarOf={lobby.avatarOf} />
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={lobby.reload} className="btn btn-primary rounded-xl px-5 py-2.5 font-semibold">
              {t('duel.refresh')}
            </button>
            <HomeButton />
          </div>
        </>
      )}

      {duel && tools === 'open' && (
        <>
          <InviteByName duel={duel} onInvited={lobby.reload} />
          <DuelInvite duel={duel} />
        </>
      )}
      {duel && tools === 'folded' && (
        <details className="w-full rounded-xl bg-slate-800/60 text-left" data-testid="duel-invite-more">
          <summary className="cursor-pointer p-4 font-semibold text-slate-100">{t('duel.inviteMore')}</summary>
          <div className="flex flex-col gap-3 px-1 pb-1">
            <InviteByName duel={duel} onInvited={lobby.reload} />
            <DuelInvite duel={duel} />
          </div>
        </details>
      )}
      {duel?.me === 'creator' && duel.status === 'open' && <CancelDuel id={duel.id} />}

      {stage === 'done' && duel && (
        <div className="flex w-full flex-col items-center gap-3" data-testid="duel-outcome">
          <p className="text-3xl font-extrabold text-amber-400">
            {t(OUTCOME_KEY[duel.winner ?? 'none'])}
          </p>
          {duel.me && duel.mine?.turn === 'done' && duel.theirs?.turn === 'done' && (
            <p className="text-lg font-bold text-slate-100" data-testid="duel-score">
              {t('duel.score', { mine: duel.mine.score ?? 0, theirs: duel.theirs.score ?? 0, name: otherName })}
            </p>
          )}
          {duel.me ? (
            <>
              <DuelResult duel={duel} avatarOf={lobby.avatarOf} />
              {lobby.guest && (
                <>
                  <p className="text-slate-300">{t('duel.guest.keep')}</p>
                  <button type="button" onClick={lobby.signIn} className="btn btn-secondary rounded-xl px-6 py-2">
                    {t('duel.guest.signUp')}
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              {(duel.winner === 'creator' || duel.winner === 'opponent') && (
                <p className="text-slate-200">{t('duel.winnerIs', { name: personName(winnerPerson(duel), t) })}</p>
              )}
              {!lobby.signedIn && (
                <>
                  <p className="text-slate-300">{t('duel.signInResult')}</p>
                  <button type="button" onClick={lobby.signIn} className={button}>
                    {t('duel.signIn')}
                  </button>
                </>
              )}
            </>
          )}
          {duel.bigWord && (
            <p className="text-slate-300">
              {t('duel.word')} <strong className="text-amber-400 uppercase">{duel.bigWord}</strong>
            </p>
          )}
        </div>
      )}

      {stage === 'done' && <HomeButton />}
      <Link to="/word-builder" className="text-amber-400 underline-offset-4 hover:underline">
        {t('duel.back')}
      </Link>
    </section>
  );
};
