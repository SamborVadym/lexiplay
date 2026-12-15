/**
 * True on a phone or tablet (a coarse pointer, i.e. a finger). There, focusing a text field opens the on-screen keyboard
 * and focusing a select opens its picker, so dialogs must not focus a form control by themselves.
 */
export const isTouchScreen = (win: Pick<Window, 'matchMedia'> | undefined = globalThis.window): boolean =>
  typeof win?.matchMedia === 'function' && win.matchMedia('(pointer: coarse)').matches;
