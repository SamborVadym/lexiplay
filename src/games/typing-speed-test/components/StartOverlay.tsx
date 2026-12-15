import { useI18n } from '../hooks/useI18n';
import type { TestStatus } from '../types/session';

interface StartOverlayProps {
  status: TestStatus;
  /** 3, 2, 1 during the countdown. */
  countdown: number | null;
  onStart: () => void;
}

/** Covers the text before the test: a Start button, then the 3-2-1 countdown. */
export const StartOverlay = ({ status, countdown, onStart }: StartOverlayProps) => {
  const { t } = useI18n();

  if (status === 'countdown') {
    return (
      <output
        data-testid="countdown"
        aria-label={t('start.startingIn')}
        className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-slate-900/80 backdrop-blur-sm"
      >
        <span className="text-8xl font-bold text-amber-400">{countdown}</span>
      </output>
    );
  }

  if (status === 'idle') {
    return (
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg bg-slate-900/70 backdrop-blur-sm">
        <button
          type="button"
          onClick={onStart}
          className="rounded-lg bg-amber-400 px-8 py-3 text-xl font-bold text-slate-900 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {t('start.button')}
        </button>
        <p className="text-sm text-slate-400">{t('start.orEnter')}</p>
      </div>
    );
  }

  return null;
};
