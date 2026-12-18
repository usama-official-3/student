import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { AuthProvider } from './auth/AuthContext';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { ConnectionBanner } from './pwa/ConnectionBanner';
import { PwaInstallPrompt } from './pwa/PwaInstallPrompt';
import { PwaUpdateBanner } from './pwa/PwaUpdateBanner';
import { ThemeProvider } from './theme/ThemeProvider';
import './styles.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element #root not found');
}

document.documentElement.classList.remove('boot-splash');

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider>
          <ToastProvider>
            <AppErrorBoundary>
              <ConnectionBanner />
              <App />
              <PwaUpdateBanner />
              <PwaInstallPrompt />
            </AppErrorBoundary>
          </ToastProvider>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
