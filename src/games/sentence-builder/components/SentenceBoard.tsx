import { useI18n } from '../hooks/useI18n';
import type { SentenceBuilderApi } from '../hooks/useSentenceBuilder';
import type { Puzzle } from '../types/sentences';
import { sentenceText } from '../utils/builder';

type Props = { game: SentenceBuilderApi; puzzle: Puzzle };

const TILE = 'btn rounded-xl border px-3 py-2 text-lg font-semibold';

/** Tells the outcome of a finished sentence, or of a first wrong try. */
const Feedback = ({ game, puzzle }: Props) => {
  const { t } = useI18n();
  const { reveal, lastResult } = game;
  if (!reveal || !lastResult) {
    return game.tryAgain ? (
      <p role="alert" className="font-semibold text-amber-300">
        {t('board.tryAgain')}
      </p>
    ) : null;
  }
  const message = lastResult.firstTry ? t('board.correct') : t('board.correctSecond');
  return (
    <output className="flex flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-800 p-4">
      <p className={reveal.correct ? 'font-semibold text-emerald-400' : 'font-semibold text-rose-400'}>{reveal.correct ? message : t('board.wrong')}</p>
      <p lang="en" data-testid="right-sentence" className="text-xl font-bold text-slate-100">
        {sentenceText(lastResult.answer, puzzle.ending)}
      </p>
      <p lang="uk" className="text-slate-300">
        {puzzle.translationUk}
      </p>
      <button type="button" onClick={game.next} className="btn btn-primary self-start rounded-xl px-5 py-2.5 font-semibold">
        {game.isLast ? t('board.finish') : t('board.next')}
      </button>
    </output>
  );
};

/** One sentence: the translation hint, the sentence being built, the words left, and the check. */
export const SentenceBoard = ({ game, puzzle }: Props) => {
  const { t } = useI18n();
  const locked = game.checking || game.reveal !== null;
  return (
    <section className="flex flex-col gap-5">
      <p className="text-sm text-slate-400">
        {t('board.progress', { current: game.step + 1, total: game.total })}
        {game.practice && ` · ${t('board.practice')}`}
      </p>
      <p data-testid="builder-streak" className="font-semibold text-amber-300">
        {t('streak.now', { count: game.streak })} · {t('streak.best', { count: game.best })}
      </p>
      <div className="flex flex-col items-start gap-2">
        <button type="button" aria-expanded={game.translationOpen} onClick={game.toggleTranslation} className="btn btn-secondary rounded-lg px-3 py-1.5 text-sm">
          {game.translationOpen ? t('board.hideTranslation') : t('board.showTranslation')}
        </button>
        {game.translationOpen && (
          <p className="text-lg text-slate-300">
            <span className="sr-only">{t('board.translation')}: </span>
            <span lang="uk">{puzzle.translationUk}</span>
          </p>
        )}
      </div>
      <fieldset
        ref={game.answerRef}
        data-testid="answer"
        className="flex min-h-20 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-slate-600 bg-slate-900 p-3"
      >
        <legend className="sr-only">{t('board.answer')}</legend>
        {game.placed.length === 0 && <span className="text-slate-500">{t('board.answerEmpty')}</span>}
        {game.placed.map((tile, position) => (
          <button
            key={tile}
            type="button"
            lang="en"
            disabled={locked}
            draggable={!locked}
            onClick={() => game.remove(position)}
            onDragStart={() => game.dragStart(tile)}
            onDragOver={game.allowDrop}
            onDrop={() => game.dropAt(position)}
            className={`${TILE} border-sky-400 bg-sky-400/15 text-slate-100`}
          >
            {puzzle.tiles[tile]}
          </button>
        ))}
        {game.complete && (
          <span aria-hidden="true" className="text-2xl font-bold text-slate-400">
            {puzzle.ending}
          </span>
        )}
      </fieldset>
      <fieldset ref={game.poolRef} data-testid="pool" className="flex min-h-14 flex-wrap gap-2">
        <legend className="sr-only">{t('board.pool')}</legend>
        {game.pool.map((tile) => (
          <button
            key={tile}
            type="button"
            lang="en"
            disabled={locked}
            draggable={!locked}
            onClick={() => game.place(tile)}
            onDragStart={() => game.dragStart(tile)}
            className={`${TILE} border-slate-600 bg-slate-800 text-slate-100`}
          >
            {puzzle.tiles[tile]}
          </button>
        ))}
      </fieldset>
      {!game.reveal && (
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={!game.complete || game.checking} onClick={game.check} className="btn btn-primary rounded-xl px-6 py-2.5 font-semibold">
            {t('board.check')}
          </button>
          <button type="button" disabled={game.placed.length === 0 || game.checking} onClick={game.clear} className="btn btn-secondary rounded-xl px-5 py-2.5 font-semibold">
            {t('board.clear')}
          </button>
        </div>
      )}
      {game.checking && <output className="text-slate-400">{t('board.checking')}</output>}
      {game.failed && (
        <p role="alert" className="text-rose-400">
          {t('board.failed')}
        </p>
      )}
      <Feedback game={game} puzzle={puzzle} />
      <p className="hidden text-sm text-slate-500 sm:block">{t('board.keys')}</p>
    </section>
  );
};
