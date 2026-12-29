import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register service worker with updateViaCache: 'none' so new deployments update immediately
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        void reg.update().catch(() => undefined);
      })
      .catch(() => {
        // Fail silently inside restricted iframes or unsupported environments
      });
  });
}

import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary.tsx';

createRoot(document.getElementById('root')!).render(
  <FirebaseErrorBoundary>
    <App />
  </FirebaseErrorBoundary>
);
