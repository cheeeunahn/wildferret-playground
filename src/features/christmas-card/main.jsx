import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './global.css';
import ChristmasCard from './ChristmasCard.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ChristmasCard />
  </StrictMode>,
);
