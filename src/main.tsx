import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import './index.css';
import { authLanding, googleEnabled, supabase } from './lib/supabase';
import { routerBasename } from './utils/router';
import { applySettings, loadSettings } from './utils/settings';

// Before the first render, so a light-theme visitor never sees a dark flash.
applySettings(loadSettings());

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter basename={routerBasename(import.meta.env.BASE_URL)}>
      <App client={supabase} google={googleEnabled} landing={authLanding} />
    </BrowserRouter>
  </StrictMode>,
);
