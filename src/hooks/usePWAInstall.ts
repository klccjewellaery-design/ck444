import { useEffect, useState, useCallback } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Keep the captured prompt in module scope so multiple components
// (App, Footer, AppDownloadModal) share the exact same live install handle.
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<(prompt: BeforeInstallPromptEvent | null) => void>();

let globalInstalled =
  typeof window !== 'undefined'
    ? window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    : false;
const installedListeners = new Set<(val: boolean) => void>();

let initialized = false;

function ensureGlobalListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    listeners.forEach((fn) => fn(sharedDeferredPrompt));
  });

  window.addEventListener('appinstalled', () => {
    globalInstalled = true;
    sharedDeferredPrompt = null;
    listeners.forEach((fn) => fn(null));
    installedListeners.forEach((fn) => fn(true));
  });

  const media = window.matchMedia('(display-mode: standalone)');
  const onDisplayChange = (ev: MediaQueryListEvent) => {
    if (ev.matches) {
      globalInstalled = true;
      installedListeners.forEach((fn) => fn(true));
    }
  };
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', onDisplayChange);
  }
}

// Capture event immediately on module import so early browser events are never missed
ensureGlobalListeners();

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    sharedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(globalInstalled);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    ensureGlobalListeners();

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handlePrompt = (next: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(next);
    };
    const handleInstalled = (val: boolean) => {
      setIsInstalled(val);
    };

    listeners.add(handlePrompt);
    installedListeners.add(handleInstalled);

    // Sync current values in case event fired before mount
    setDeferredPrompt(sharedDeferredPrompt);
    setIsInstalled(
      globalInstalled ||
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );

    return () => {
      listeners.delete(handlePrompt);
      installedListeners.delete(handleInstalled);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = sharedDeferredPrompt;
    if (!promptEvent) return 'unavailable';
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      sharedDeferredPrompt = null;
      listeners.forEach((fn) => fn(null));
      if (outcome === 'accepted') {
        globalInstalled = true;
        installedListeners.forEach((fn) => fn(true));
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}
