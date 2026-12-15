import { Link } from 'react-router';
import type { GameEntry } from '../data/games';
import { useI18n } from '../hooks/useI18n';
import { ACCENT_CLASSES } from '../utils/games';

type Props = { game: GameEntry };

export const GameCard = ({ game }: Props) => {
  const { t } = useI18n();
  const accent = ACCENT_CLASSES[game.accent];
  return (
    <Link
      to={game.path}
      // Start loading the game as soon as the card is hovered or focused, so it opens faster (the import is cached).
      onPointerEnter={() => void game.load()}
      onFocus={() => void game.load()}
      className="card-link flex h-full flex-col gap-4 rounded-3xl border border-slate-700 bg-slate-800 p-6"
    >
      <span
        aria-hidden="true"
        className={`flex size-14 items-center justify-center rounded-2xl text-3xl ring-1 ${accent.badge}`}
      >
        {game.emoji}
      </span>
      <span className="flex flex-col gap-2">
        <span className="text-xl font-bold text-slate-100">{t(`game.${game.id}.title`)}</span>
        <span className="text-slate-300">{t(`game.${game.id}.description`)}</span>
      </span>
      <span className={`mt-auto pt-2 font-bold ${accent.label}`}>
        {t('game.play')} <span aria-hidden="true">→</span>
      </span>
    </Link>
  );
};
