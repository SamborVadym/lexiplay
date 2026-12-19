import { DuelPage } from './components/DuelPage';
import { SoloGame } from './components/SoloGame';
import { useDuelId } from './hooks/useDuelId';

/** Memory Match: flip the cards to find each English word's Ukrainian translation. `?duel=<id>` opens a duel. */
export const MemoryMatch = () => {
  const duelId = useDuelId();
  return (
    <div data-game="memory-match" className="flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold text-slate-100">Memory Match</h1>
      {duelId ? <DuelPage key={duelId} id={duelId} /> : <SoloGame />}
    </div>
  );
};
