import { useI18n } from '../hooks/useI18n';
import type { SentenceLevel } from '../types/sentences';
import { SET_SIZE } from '../utils/builder';
import { Button } from '../../../components/Button';

type Props = { level: SentenceLevel; loading: boolean; onStart: () => void };

export const BuilderIntro = ({ level, loading, onStart }: Props) => {
  const { t } = useI18n();
  return (
    <section className="flex flex-col items-start gap-4">
      <p className="text-sm font-semibold uppercase tracking-wide text-sky-300">{t('intro.level', { level })}</p>
      <p className="max-w-xl text-slate-300">{t('intro.text', { count: SET_SIZE })}</p>
      <Button type="button" disabled={loading} onClick={onStart}>
        {loading ? t('intro.loading') : t('intro.start')}
      </Button>
    </section>
  );
};
