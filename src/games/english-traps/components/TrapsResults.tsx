import { HomeButton } from '../../../components/HomeButton';
import { useI18n } from '../hooks/useI18n';
import type { TrapsSummary } from '../types/traps';

type Props = { summary: TrapsSummary; onAgain: () => void };

/** The score, how each kind of trap went, and the traps to review. */
export const TrapsResults = ({ summary, onAgain }: Props) => {
  const { t } = useI18n();
  return (
    <section aria-label={t('results.title')} className="flex flex-col gap-6">
      <p data-testid="traps-score" className="text-4xl font-bold text-rose-300">
        {t('results.score', { score: summary.score, total: summary.total })}
      </p>
      <p data-testid="traps-run-streak" className="font-semibold text-amber-300">
        {t('streak.now', { count: summary.streak })} · {t('streak.best', { count: summary.best })}
      </p>
      <p className="text-sm text-slate-400">{t('streak.carry')}</p>
      {summary.missed.length === 0 ? (
        <p className="text-lg font-semibold text-emerald-400">{t('results.perfect')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-slate-100">{t('results.missed')}</h2>
          <ul className="flex flex-col gap-3">
            {summary.missed.map(({ presented, picked }) => (
              <li key={presented.trap.id} className="flex flex-col gap-1 rounded-2xl border border-slate-700 bg-slate-800 p-4">
                <p lang="en" className="font-semibold text-slate-100">
                  {presented.trap.prompt}
                </p>
                <p lang="en" className="text-rose-300">
                  {t('results.yourAnswer', { answer: presented.options[picked] ?? '' })}
                </p>
                <p lang="en" className="text-emerald-300">
                  {t('results.rightAnswer', { answer: presented.options[presented.correct ?? -1] ?? '' })}
                </p>
                <p lang="uk" className="text-slate-300">
                  {presented.reveal?.explanationUk}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-slate-100">{t('results.topics')}</h2>
        <ul className="flex flex-wrap gap-2">
          {summary.topics.map(({ topic, correct, total }) => (
            <li key={topic} className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">
              {t(`topic.${topic}`)} {correct}/{total}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onAgain} className="btn btn-primary rounded-xl px-5 py-2.5 font-semibold">
          {t('results.again')}
        </button>
        <HomeButton />
      </div>
    </section>
  );
};
