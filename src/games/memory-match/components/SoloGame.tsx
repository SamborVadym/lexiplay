import { useI18n } from '../hooks/useI18n';
import { useMemoryMatch } from '../hooks/useMemoryMatch';
import { MemoryBoard } from './MemoryBoard';
import { MemoryIntro } from './MemoryIntro';
import { MemoryResults } from './MemoryResults';

/** A solo round: the start screen, the board, then the results. */
export const SoloGame = () => {
  const { t } = useI18n();
  const game = useMemoryMatch();
  const { phase, finish } = game.board.state;
  const challenge = { can: game.canChallenge, state: game.duel, onChallenge: game.challenge };
  if (phase === 'intro') return <MemoryIntro level={game.level} signedIn={game.signedIn} challenge={challenge} onStart={game.start} />;
  if (phase === 'done' && finish) {
    return <MemoryResults finish={finish} wrong={game.board.state.wrong} flips={game.board.state.flips} online={game.board.online} signedIn={game.signedIn} challenge={challenge} onAgain={game.start} />;
  }
  return <MemoryBoard board={game.board} onRetry={game.start} retryLabel={t('board.newBoard')} />;
};
