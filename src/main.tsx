import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './shared/styles/themes.css';
import './shared/styles/base.css';
import './shared/styles/layouts.css';
import './shared/styles/animations.css';
import './editor/studio.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
