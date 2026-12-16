import { useI18n } from '../hooks/useI18n';
import { TRAP_COUNT } from '../utils/traps';

type Props = { loading: boolean; onStart: () => void };

export const TrapsIntro = ({ loading, onStart }: Props) => {
  const { t } = useI18n();
  return (
    <section className="flex flex-col items-start gap-4">
      <p className="max-w-xl text-slate-300">{t('intro.text', { count: TRAP_COUNT })}</p>
      <button type="button" disabled={loading} onClick={onStart} className="btn btn-primary rounded-xl px-6 py-3 font-semibold disabled:opacity-60">
        {loading ? t('intro.loading') : t('intro.start')}
      </button>
    </section>
  );
};
