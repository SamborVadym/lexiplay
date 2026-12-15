import { useEffect, useRef, type SyntheticEvent } from 'react';

/**
 * A native modal `<dialog>`: opens with `showModal` (the page behind can't be clicked or tabbed to), focuses the safe
 * choice (`cancelRef`), treats Esc as cancel, and gives focus back to whatever had it before.
 */
export const useDialog = (onCancel: () => void) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Older browsers (and jsdom) have no showModal; the dialog then just shows on top.
    if (typeof dialog?.showModal === 'function') dialog.showModal();
    else dialog?.setAttribute('open', '');
    cancelRef.current?.focus();
    return () => before?.focus();
  }, []);

  /** Esc fires "cancel" on a modal dialog; close it the React way instead of letting the browser close it. */
  const handleCancel = (event: SyntheticEvent) => {
    event.preventDefault();
    onCancel();
  };

  return { dialogRef, cancelRef, handleCancel };
};
