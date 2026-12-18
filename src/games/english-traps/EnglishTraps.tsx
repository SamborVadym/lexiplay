import { TrapsIntro } from './components/TrapsIntro';
import { TrapsResults } from './components/TrapsResults';
import { TrapView } from './components/TrapView';
import { useEnglishTraps } from './hooks/useEnglishTraps';

/** English Traps: 10 quick questions on mistakes Ukrainian speakers really make, with an explanation after each. */
export const EnglishTraps = () => {
  const game = useEnglishTraps();
  const { presented, summary } = game;
  return (
    <div data-game="english-traps" className="flex flex-col gap-6">
      <h1 translate="no" className="text-3xl font-extrabold text-slate-100">English Traps</h1>
      {game.phase !== 'playing' && <TrapsIntro loading={game.phase === 'loading'} onStart={game.start} />}
      {presented && (
        <TrapView
          presented={presented}
          step={game.step}
          total={game.total}
          picked={game.picked}
          checking={game.checking}
          failed={game.failed}
          streak={game.streak}
          best={game.best}
          isLast={game.step === game.total - 1}
          onPick={game.pick}
          onNext={game.next}
        />
      )}
      {summary && <TrapsResults summary={summary} onAgain={game.start} />}
    </div>
  );
};
