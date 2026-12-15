import { GAMES } from '../data/games';
import { useI18n } from '../hooks/useI18n';
import { GameCard } from './GameCard';

export const GamesSection = () => {
  const { t } = useI18n();
  return (
    <section id="games" aria-labelledby="games-title" className="scroll-mt-6">
      <h2 id="games-title" className="mb-5 text-2xl font-bold text-slate-100">
        {t('games.title')}
      </h2>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((game) => (
          <li key={game.id}>
            <GameCard game={game} />
          </li>
        ))}
      </ul>
      <p className="mt-6 text-slate-400">{t('games.more')}</p>
    </section>
  );
};
