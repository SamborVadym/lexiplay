import { Link } from 'react-router';
import { useI18n } from '../hooks/useI18n';
import type { DuelItemState, DuelRecordItem } from '../types/duelRecord';
import { duelAgainstKey, duelItemState, duelListPerson, duelRecordPath, duelResultKey, duelScores } from '../utils/duelRecord';
import { GAMES } from '../data/games';
import { Avatar } from './Avatar';
import { cardClass } from '../utils/cardClass';

type Props = { items: readonly DuelRecordItem[]; avatarOf: (path: string | null) => string | null };

const COLOUR: Readonly<Record<DuelItemState, string>> = {
  won: 'text-emerald-400',
  lost: 'text-rose-400',
  draw: 'text-slate-300',
  playFirst: 'text-amber-400',
  yourTurn: 'text-amber-400',
  invited: 'text-amber-400',
  waitingJoin: 'text-slate-400',
  waitingInvited: 'text-slate-400',
  waitingTurn: 'text-slate-400',
  inProgress: 'text-slate-400',
  expired: 'text-slate-500',
};

/** Duels, each with the other player, its result or what happens next, and a link to its page. */
export const DuelList = ({ items, avatarOf }: Props) => {
  const { t, language } = useI18n();
  const opponentName = (item: DuelRecordItem): string =>
    duelListPerson(item)?.deleted ? t('duels.deletedPlayer') : (duelListPerson(item)?.name ?? t('duels.friend'));
  const label = (item: DuelRecordItem): string => {
    const state = duelItemState(item);
    const name = opponentName(item);
    if (state === 'won' || state === 'lost' || state === 'draw') return t(duelResultKey(state, item.game), duelScores(item, language));
    return t(`duels.${state}`, { name });
  };
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.id}>
          <Link to={duelRecordPath(item)} className={`${cardClass('tile')} flex items-center gap-3 hover:bg-slate-700`}>
            <Avatar url={avatarOf(duelListPerson(item)?.avatar ?? null)} name={duelListPerson(item)?.name ?? ''} className="h-8 w-8 text-xs" />
            <span className="flex flex-1 flex-col text-slate-200">
              <span>{t(duelAgainstKey(item), { name: opponentName(item) })}</span>
              <span className="text-xs text-slate-400">
                <span aria-hidden="true">{GAMES.find(({ id }) => id === item.game)?.emoji} </span>
                {t(`game.${item.game}.title`)}
              </span>
            </span>
            <span className={`text-right font-bold ${COLOUR[duelItemState(item)]}`}>{label(item)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
};
