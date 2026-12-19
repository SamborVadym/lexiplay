import { useI18n } from '../hooks/useI18n';
import { Button } from '../../../components/Button';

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
      <Button
        type="button"
        onClick={onRestart}
        variant="quiet"
      >
        {t('controls.restart')}
      </Button>
      <Button
        type="button"
        onClick={onNewText}
        variant="quiet"
      >
        {t('controls.newText')}
      </Button>
      {!isTouch && <p className="self-center text-xs text-slate-500">{t('controls.tipEsc')}</p>}
    </div>
  );
};
