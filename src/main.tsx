import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { AuthActionPage, isAuthActionUrl } from './components/AuthActionPage';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    {isAuthActionUrl() ? (
      <AuthActionPage />
    ) : (
      <AuthProvider>
        <App />
      </AuthProvider>
    )}
  </ErrorBoundary>
);
