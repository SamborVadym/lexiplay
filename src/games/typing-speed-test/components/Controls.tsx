import { useI18n } from '../hooks/useI18n';

interface ControlsProps {
  /** On a touch screen there is no Esc key, so the keyboard tip is hidden. */
  isTouch: boolean;
  onRestart: () => void;
  onNewText: () => void;
}

export const Controls = ({ isTouch, onRestart, onNewText }: ControlsProps) => {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        onClick={onRestart}
        className="rounded-md bg-slate-700 px-4 py-2 pointer-coarse:py-3 text-sm font-medium text-slate-100 hover:bg-slate-600 focus:outline-2 focus:outline-amber-400"
      >
        {t('controls.restart')}
      </button>
      <button
        type="button"
        onClick={onNewText}
        className="rounded-md bg-slate-700 px-4 py-2 pointer-coarse:py-3 text-sm font-medium text-slate-100 hover:bg-slate-600 focus:outline-2 focus:outline-amber-400"
      >
        {t('controls.newText')}
      </button>
      {!isTouch && <p className="self-center text-xs text-slate-500">{t('controls.tipEsc')}</p>}
    </div>
  );
};
