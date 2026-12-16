import { useI18n } from '../../hooks/useI18n';
import type { BoardEntry } from '../../types/leaderboard';
import { Avatar } from '../Avatar';

type Props = {
  entries: readonly BoardEntry[];
  avatarOf: (path: string | null) => string | null;
  /** The score as shown, e.g. "12 words". */
  scoreLabel: (score: number) => string;
};

/** The players of a board, the viewer's own row marked. */
export const BoardRows = ({ entries, avatarOf, scoreLabel }: Props) => {
  const { t } = useI18n();
  return (
    <ol className="flex flex-col gap-1">
      {entries.map((entry) => (
        <li key={entry.place} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${entry.me ? 'bg-amber-400/15 ring-1 ring-amber-400/40' : ''}`}>
          <span className="w-8 text-right font-extrabold text-slate-400">#{entry.place}</span>
          <Avatar url={avatarOf(entry.avatar)} name={entry.name ?? ''} className="h-8 w-8 text-xs" />
          <span className="flex-1 truncate text-slate-100">
            {entry.name ?? t('stats.player')}
            {entry.me && <span className="text-amber-400"> ({t('stats.you')})</span>}
          </span>
          <span className="font-bold text-slate-200">{scoreLabel(entry.score)}</span>
        </li>
      ))}
    </ol>
  );
};
