/** Esc restarts the test, except inside a dialog, where Esc closes the dialog. */
export const isRestartShortcut = (key: string, target: EventTarget | null): boolean =>
  key === 'Escape' && !(target instanceof Element && target.closest('dialog') !== null);
