import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.tsx';
import { reportErrors } from './lib/report.ts';
import { applyTheme } from './lib/theme.ts';

reportErrors();
applyTheme();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
