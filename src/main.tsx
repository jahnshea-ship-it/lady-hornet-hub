import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../lady_hornet_softball_diamond_hub';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
