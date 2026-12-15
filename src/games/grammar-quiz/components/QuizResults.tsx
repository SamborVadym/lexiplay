import { useI18n } from '../hooks/useI18n';
import type { QuizSummary } from '../types/quiz';
import { formatDuration, topicLabel } from '../utils/quiz';

type Props = {
  summary: QuizSummary;
  explainIn: 'uk' | 'en';
  onRetrySame: () => void;
  onNewQuestions: () => void;
};

export const QuizResults = ({ summary, explainIn, onRetrySame, onNewQuestions }: Props) => {
  const { t } = useI18n();
  return (
    <section aria-label={t('results.title')} className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-10">
        <p data-testid="quiz-score" className="text-4xl font-bold text-violet-300">
          {t('results.score', { score: summary.score, total: summary.total })}
        </p>
        <p className="text-slate-400">
          {t('results.time')}: {formatDuration(summary.elapsedMs)}
        </p>
      </div>
      {summary.missed.length === 0 ? (
        <p className="text-lg font-semibold text-emerald-400">{t('results.perfect')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-slate-100">{t('results.missed')}</h2>
          <ul className="flex flex-col gap-3">
            {summary.missed.map(({ presented, picked }) => (
              <li key={presented.question.id} className="flex flex-col gap-1 rounded-2xl border border-slate-700 bg-slate-800 p-4">
                <p lang="en" className="font-semibold text-slate-100">
                  {presented.question.prompt}
                </p>
                <p lang="en" className="text-rose-300">
                  {t('results.yourAnswer', { answer: presented.options[picked] ?? '' })}
                </p>
                <p lang="en" className="text-emerald-300">
                  {t('results.rightAnswer', { answer: presented.options[presented.correct] ?? '' })}
                </p>
                <p className="text-slate-300">{explainIn === 'uk' ? presented.question.explanationUk : presented.question.explanationEn}</p>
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
              {topicLabel(topic)} {correct}/{total}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onRetrySame} className="rounded-xl border border-slate-600 px-5 py-2.5 font-semibold text-slate-100">
          {t('results.retrySame')}
        </button>
        <button type="button" onClick={onNewQuestions} className="rounded-xl bg-violet-500 px-5 py-2.5 font-semibold text-white">
          {t('results.newQuestions')}
        </button>
      </div>
    </section>
  );
};
