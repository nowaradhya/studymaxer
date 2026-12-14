import { registerSW } from 'virtual:pwa-register';

const UPDATE_CHECK_THROTTLE_MS = 30_000;

/**
 * Registers the PWA Service Worker and checks silently on every app open,
 * tab focus resume, and online reconnect — activating waiting updates in the
 * background without showing UI prompts or causing mid-session reload flicker.
 */
export function initSilentUpdater(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  let pendingUpdate = false;
  let lastCheckAt = 0;

  const safeCheckForUpdate = async (registration: ServiceWorkerRegistration | undefined) => {
    if (!registration) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const now = Date.now();
    if (now - lastCheckAt < UPDATE_CHECK_THROTTLE_MS) return;
    lastCheckAt = now;
    try {
      await registration.update();
    } catch {
      // Ignore transient offline or network update check failures silently
    }
  };

  let updateSW: ((reloadPage?: boolean) => Promise<void>) | undefined;

  const applyPendingSilently = () => {
    if (!pendingUpdate || !updateSW) return;
    pendingUpdate = false;
    // Pass false so we activate the waiting worker without forcing a visible mid-session page flash;
    // the new version runs cleanly on next open/navigation with zero flicker.
    void updateSW(false).catch(() => {
      // Silently ignore activation failures while offline
    });
  };

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      pendingUpdate = true;
      // Activate waiting SW immediately without forcing a visible mid-session page reload (zero flicker)
      applyPendingSilently();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      // If an update was already waiting at launch, activate silently without reloading
      if (registration.waiting) {
        pendingUpdate = true;
        applyPendingSilently();
      }

      // Check immediately on app open (bypassing throttle for initial boot)
      lastCheckAt = 0;
      void safeCheckForUpdate(registration);

      const handleVisibilityChange = () => {
        if (document.visibilityState === 'hidden') {
          applyPendingSilently();
        } else if (document.visibilityState === 'visible') {
          void safeCheckForUpdate(registration);
        }
      };

      const handleOnline = () => {
        lastCheckAt = 0;
        void safeCheckForUpdate(registration);
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('online', handleOnline);
      window.addEventListener('pagehide', applyPendingSilently);
    },
    onOfflineReady() {
      // Silent by design — no notification shown
    },
  });
}
