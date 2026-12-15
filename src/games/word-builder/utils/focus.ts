import type { MouseEvent } from 'react';

/**
 * For buttons next to the word input (Add, ⌫, ×, the letter tiles): a press doesn't take focus away from the input, so
 * the phone's keyboard stays open. The click still happens as usual.
 */
export const keepInputFocus = (event: MouseEvent) => event.preventDefault();
