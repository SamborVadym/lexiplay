import { useI18n } from '../hooks/useI18n';

type Props = {
  count: number;
  disabled: boolean;
  /** "My words" is open: the button closes it again. */
  open?: boolean;
  onClick: () => void;
};

const titleKey = (disabled: boolean, open: boolean) => {
  if (disabled) return 'myWords.disabled';
  return open ? 'myWords.close' : 'myWords.button';
};

export const MyWordsButton = ({ count, disabled, open = false, onClick }: Props) => {
  const { t } = useI18n();
  // Nothing saved yet: there is nothing to open, so the button stays hidden until the first word is saved.
  if (count === 0 && !open) return null;
  const title = t(titleKey(disabled, open));
  return (
    <button
      type="button"
      aria-label={title}
      aria-pressed={open}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`btn btn-icon absolute top-[max(1rem,env(safe-area-inset-top))] left-[max(1rem,env(safe-area-inset-left))] flex items-center gap-1.5 p-2 ${open ? 'bg-slate-800 text-amber-400' : ''}`}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
      </svg>
      {count > 0 && <span className="text-sm font-semibold" data-testid="saved-count">{count}</span>}
    </button>
  );
};
