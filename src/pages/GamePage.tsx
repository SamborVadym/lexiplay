import { Suspense } from 'react';
import { GameShell } from '../components/GameShell';
import type { GameEntry } from '../data/games';
import { useI18n } from '../hooks/useI18n';

type Props = { game: GameEntry };

/** A game's page: the back link, and the game itself, loaded on demand. */
export const GamePage = ({ game }: Props) => {
  const { t } = useI18n();
  const Game = game.component;
  return (
    <GameShell>
      <Suspense fallback={<p className="text-slate-400">{t('game.loading')}</p>}>
        <Game />
      </Suspense>
    </GameShell>
  );
};
