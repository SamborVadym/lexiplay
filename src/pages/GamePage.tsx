import { Suspense } from 'react';
import { GameShell } from '../components/GameShell';
import type { GameEntry } from '../data/games';
import { useI18n } from '../hooks/useI18n';

type Props = { game: GameEntry };

/** A game's page: the game itself (loaded on demand), or a stand-in with a link until its code has moved in. */
export const GamePage = ({ game }: Props) => {
  const { t } = useI18n();
  if ('component' in game) {
    const Game = game.component;
    return (
      <GameShell>
        <Suspense fallback={<p className="text-slate-400">{t('game.loading')}</p>}>
          <Game />
        </Suspense>
      </GameShell>
    );
  }
  return (
    <GameShell>
      <h1 className="text-3xl font-extrabold text-slate-100">{t(`game.${game.id}.title`)}</h1>
      <p className="text-slate-300">{t('game.moving')}</p>
      <a href={game.legacyUrl} className="btn btn-primary w-fit rounded-2xl px-6 py-3">
        {t('game.openLegacy')}
      </a>
    </GameShell>
  );
};
