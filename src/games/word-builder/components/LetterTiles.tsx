import { keepInputFocus } from '../utils/focus';
import { usedTiles } from '../utils/letters';
import { useI18n } from '../hooks/useI18n';

type Props = {
  bigWord: string;
  input: string;
  /** Tapped tiles, by index. */
  picked?: readonly number[];
  /** When given, every tile is a button that adds its letter (for touch screens). */
  onTap?: ((index: number) => void) | undefined;
};

const tileClass = (used: boolean) =>
  `flex h-11 w-8 items-center justify-center rounded-lg text-xl font-bold uppercase sm:h-12 sm:w-10 sm:text-2xl ${
    used ? 'bg-slate-700 text-slate-400' : 'bg-amber-400 text-slate-900'
  }`;

const NO_TILES: readonly number[] = [];

export const LetterTiles = ({ bigWord, input, picked = NO_TILES, onTap }: Props) => {
  const { t } = useI18n();
  const used = usedTiles(bigWord, input, picked);
  return (
    <ul aria-label={t('game.bigWord', { word: bigWord })} className="flex flex-wrap justify-center gap-1 sm:gap-1.5">
      {[...bigWord].map((letter, index) => {
        const isUsed = used[index] === true;
        return (
          // The same letter can appear twice in a word, so the position is the only stable key.
          // oxlint-disable-next-line react/no-array-index-key
          <li key={index} data-used={isUsed}>
            {onTap ? (
              <button
                type="button"
                aria-label={t('game.letter', { letter: letter.toUpperCase() })}
                disabled={isUsed}
                onClick={() => onTap(index)}
                onMouseDown={keepInputFocus}
                className={`btn ${tileClass(isUsed)} disabled:cursor-default disabled:opacity-100`}
              >
                {letter}
              </button>
            ) : (
              <span className={tileClass(isUsed)}>{letter}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
};
