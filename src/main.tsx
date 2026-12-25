import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register service worker so PWA install prompt (beforeinstallprompt) works in dev & prod
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Fail silently inside restricted iframes or unsupported environments
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
