import { useEffect, useRef, type SyntheticEvent } from 'react';
import { isTouchScreen } from '../utils/touch';

/**
 * A native modal `<dialog>` (as in Word Builder): opens with `showModal` (the page behind can't be clicked or tabbed to),
 * focuses `focusRef`, treats Esc as close, and gives focus back to whatever had it before.
 */
export const useDialog = <T extends HTMLElement>(onClose: () => void) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const focusRef = useRef<T>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Older browsers (and jsdom) have no showModal; the dialog then just shows on top.
    if (typeof dialog?.showModal === 'function') dialog.showModal();
    else dialog?.setAttribute('open', '');
    // On a phone, focusing a field would open the keyboard or a select's picker by itself; the dialog keeps the focus.
    if (!isTouchScreen()) focusRef.current?.focus();
    return () => before?.focus();
  }, []);

  /** Esc fires "cancel" on a modal dialog; close it the React way instead of letting the browser close it. */
  const handleCancel = (event: SyntheticEvent) => {
    event.preventDefault();
    onClose();
  };

  return { dialogRef, focusRef, handleCancel };
};
