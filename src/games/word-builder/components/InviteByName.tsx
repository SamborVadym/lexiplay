import { Avatar } from '../../../components/Avatar';
import { useI18n } from '../hooks/useI18n';
import { useInviteByName } from '../hooks/useInviteByName';
import type { DuelView } from '../types/duel';
import { personName } from '../utils/duel';
import { Button } from '../../../components/Button';
import { Alert } from '../../../components/Alert';
import { TextInput } from '../../../components/Field';
import { cardClass } from '../../../utils/cardClass';

type Props = { duel: DuelView; onInvited: () => void };

/** On a duel nobody has joined: find a player by nickname and invite them; the duel then shows in their list. */
export const InviteByName = ({ duel, onInvited }: Props) => {
  const { t } = useI18n();
  const invite = useInviteByName(duel.id, onInvited);
  const problemId = 'invite-problem';
  const message = invite.messageKey ? t(invite.messageKey) : null;

  return (
    <div className={`${cardClass('note')} flex w-full flex-col gap-3 text-left`} data-testid="duel-invite-by-name">
      <p className="font-semibold text-slate-100">{t('duel.invite.title')}</p>
      {duel.invited && (
        <p className="text-emerald-400" data-testid="duel-invited">
          {t('duel.invite.sent', { name: personName(duel.invited, t) })}
        </p>
      )}
      <label className="flex flex-col gap-1 text-sm text-slate-300">
        {t('duel.invite.label')}
        <TextInput
          type="search"
          value={invite.query}
          maxLength={20}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={invite.hasProblem}
          aria-describedby={message ? problemId : undefined}
          onChange={(event) => invite.setQuery(event.target.value)}
        />
      </label>
      {message && (
        <Alert id={problemId}>
          {message}
        </Alert>
      )}
      {invite.noMatches && <p className="text-slate-400">{t('duel.invite.noMatches')}</p>}
      {invite.players.length > 0 && (
        <ul className="flex flex-col gap-2">
          {invite.players.map((player) => (
            <li key={player.name} className="flex items-center gap-3">
              <Avatar url={invite.avatarOf(player.avatar)} name={player.name} className="h-8 w-8 text-xs" />
              <span className="flex-1 text-slate-200">{player.name}</span>
              <Button
                type="button"
                disabled={invite.inviting !== null}
                onClick={() => invite.invite(player.name)}
                size="sm"
              >
                {t('duel.invite.button')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
