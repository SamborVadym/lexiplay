import { TextDecoder, TextEncoder } from 'node:util';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useAppStore } from '../../src/store/appStore';

// jsdom lacks these; react-router needs them.
Object.assign(globalThis, { TextEncoder, TextDecoder });
// jsdom only logs "not implemented" for this; a new page scrolls to the top with it (usePageTop).
window.scrollTo = () => undefined;

afterEach(() => {
  // Unmount first, so resetting the store doesn't re-render a finished test outside act().
  cleanup();
  // The store is one per app: every test starts from its initial state (reset first, as that writes the settings).
  useAppStore.setState(useAppStore.getInitialState(), true);
  sessionStorage.clear();
  localStorage.clear();
});
