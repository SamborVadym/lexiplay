import { useI18n } from '../hooks/useI18n';
import type { QuizLevel } from '../types/quiz';
import { QUESTION_COUNT } from '../utils/quiz';
import { Button } from '../../../components/Button';

type Props = { level: QuizLevel; loading: boolean; onStart: () => void };

export const QuizIntro = ({ level, loading, onStart }: Props) => {
  const { t } = useI18n();
  return (
    <section className="flex flex-col items-start gap-4">
      <p className="text-sm font-semibold uppercase tracking-wide text-violet-300">{t('intro.level', { level })}</p>
      <p className="max-w-xl text-slate-300">{t('intro.text', { count: QUESTION_COUNT })}</p>
      <Button
        type="button"
        disabled={loading}
        onClick={onStart}
      >
        {loading ? t('intro.loading') : t('intro.start')}
      </Button>
    </section>
  );
};
