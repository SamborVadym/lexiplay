import { render as rtlRender, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';

/** `render` with a router around it, for components that now hold a link (the Home button). */
export const render = (ui: ReactElement, options?: Omit<RenderOptions, 'queries'>) =>
  rtlRender(ui, { wrapper: MemoryRouter, ...options });
