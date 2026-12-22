import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import './phase12.css';
import './pro.css';
import './v12.css';
import './v13.css';
import './v14.css';
import './v15.css';
import './v16.css';
import './v17.css';
import { ErrorBoundary } from './Pro';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><ErrorBoundary lang={localStorage.getItem('ab-lang') === 'en' ? 'en' : 'bn'}><App /></ErrorBoundary></React.StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { }); });
}
