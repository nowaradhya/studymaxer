import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initSilentUpdater } from './utils/silentUpdater';
import './styles.css';

initSilentUpdater();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
