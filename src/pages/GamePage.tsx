import { GameShell } from '../components/GameShell';
import type { GameEntry } from '../data/games';
import { useI18n } from '../hooks/useI18n';

type Props = { game: GameEntry };

/** Stand-in until the game's code has moved into Lexiplay. */
export const GamePage = ({ game }: Props) => {
  const { t } = useI18n();
  return (
    <GameShell>
      <h1 className="text-3xl font-extrabold text-slate-100">{t(`game.${game.id}.title`)}</h1>
      <p className="text-slate-300">{t('game.moving')}</p>
      <a href={game.legacyUrl} className="btn w-fit rounded-2xl bg-amber-400 px-6 py-3 text-slate-900 hover:brightness-110">
        {t('game.openLegacy')}
      </a>
    </GameShell>
  );
};
