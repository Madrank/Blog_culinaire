import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import './index.css';

if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()], tracesSampleRate: 0.5, replaysOnErrorSampleRate: 1.0 });
}

const ErrorFallback = () => (<div className="p-8 text-center"><h2 className="text-2xl font-bold text-red-500">❌ Erreur d'interface</h2><p className="mt-2 text-gray-600 dark:text-gray-400">L'équipe a été notifiée. Rechargez.</p></div>);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <Sentry.ErrorBoundary fallback={ErrorFallback}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Sentry.ErrorBoundary>
    </ThemeProvider>
  </React.StrictMode>
);
