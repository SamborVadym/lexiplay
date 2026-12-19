import { useI18n } from '../hooks/useI18n';
import type { CardFace } from '../types/memory';

type Props = {
  index: number;
  face: CardFace | null;
  matched: boolean;
  /** Two cards up that don't match. */
  wrong: boolean;
  pending: boolean;
  onFlip: (card: number) => void;
};

const stateOf = (up: boolean) => (up ? 'up' : 'down');

/** One card: the back (with its number for screen readers) until flipped, then the word; it turns over in 3D. */
export const MemoryCard = ({ index, face, matched, wrong, pending, onFlip }: Props) => {
  const { t } = useI18n();
  const up = face !== null;
  let ring = 'ring-slate-700';
  if (matched) ring = 'ring-emerald-400';
  else if (wrong) ring = 'ring-rose-400';
  else if (up) ring = 'ring-fuchsia-300';
  return (
    <button
      type="button"
      data-testid={`card-${index}`}
      data-state={matched ? 'matched' : stateOf(up)}
      disabled={matched}
      aria-label={up ? undefined : t('board.cardDown', { number: index + 1 })}
      onClick={() => onFlip(index)}
      className="group relative aspect-[3/4] w-full rounded-2xl perspective-[800px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:aspect-[4/3]"
    >
      <span
        className={`absolute inset-0 rounded-2xl transition-transform duration-300 transform-3d motion-reduce:transition-none ${up ? 'rotate-y-180' : ''}`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 flex items-center justify-center rounded-2xl bg-fuchsia-500/20 text-3xl font-black text-fuchsia-300 ring-1 ring-fuchsia-400/40 backface-hidden group-hover:bg-fuchsia-500/30 sm:text-4xl ${pending ? 'animate-pulse' : ''}`}
        >
          ?
        </span>
        <span
          className={`absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-slate-800 p-1.5 ring-2 rotate-y-180 backface-hidden ${ring} ${matched ? 'opacity-70' : ''}`}
        >
          {face && (
            <>
              <span aria-hidden="true" className="text-[0.65rem] font-bold uppercase tracking-wider text-slate-500">
                {face.lang === 'en' ? t('board.en') : t('board.uk')}
              </span>
              <span
                lang={face.lang}
                className={`text-center text-sm leading-tight font-bold break-words hyphens-auto sm:text-lg ${face.lang === 'en' ? 'text-slate-100' : 'text-amber-300'}`}
              >
                {face.text}
              </span>
            </>
          )}
        </span>
      </span>
    </button>
  );
};
