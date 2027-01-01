import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import './styles/index.css';
import './styles/atlas.css';
import './styles/voyage.css';
import './styles/passport-home.css';
import App from './app/App';

const analyticsEnabled =
  (import.meta as ImportMeta & { env?: Record<string, string> }).env?.VITE_ANALYTICS === '1';
const isLocalPreview = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {analyticsEnabled && !isLocalPreview && <Analytics />}
    {analyticsEnabled && !isLocalPreview && <SpeedInsights />}
  </StrictMode>
);
