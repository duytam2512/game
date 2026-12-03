import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export type SyncCheckState = 'idle' | 'checking' | 'up-to-date' | 'updating' | 'offline';

interface VersionManifest {
  buildId: string;
  builtAt?: string;
}

const LAST_SYNCED_BUILD_KEY = 'point_war_last_synced_build';
const AUTO_RELOAD_GUARD_KEY = 'point_war_reloaded_for_build';

/**
 * Reloads the page cleanly to activate newly downloaded server/Studio bundles
 * while preserving 100% of local device progress (localStorage) and unchanged
 * Workbox precached assets. Never sends local data back to the server.
 */
function reloadFreshPreservingSave(targetBuildId?: string): void {
  if (typeof window === 'undefined') return;
  if (targetBuildId) {
    try {
      sessionStorage.setItem(AUTO_RELOAD_GUARD_KEY, targetBuildId);
      localStorage.setItem(LAST_SYNCED_BUILD_KEY, targetBuildId);
    } catch {
      // Ignore storage errors
    }
  }
  const url = new URL(window.location.href);
  url.searchParams.set('_sync', String(Date.now()));
  window.location.replace(url.toString());
}

/**
 * Strictly one-way download-only sync (Google AI Studio / Server -> Device).
 * - Only pulls changed bundles/assets via GET & Workbox revision diffing.
 * - Keeps unchanged cached assets intact (no full cache wipe).
 * - Never uploads or syncs local device saves/settings back to Studio/server.
 */
export function useAppUpdateSync(canAutoReload: boolean) {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [syncState, setSyncState] = useState<SyncCheckState>('idle');
  const [latestBuildId, setLatestBuildId] = useState<string | null>(null);

  const canAutoReloadRef = useRef(canAutoReload);
  canAutoReloadRef.current = canAutoReload;

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const isReloadingRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);

  const currentBuildId =
    typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

  const applyUpdate = useCallback(async (targetBuildId?: string) => {
    if (isReloadingRef.current) return;
    isReloadingRef.current = true;
    setSyncState('updating');

    try {
      // Let Workbox fetch ONLY changed revision files and clean up only outdated entries;
      // never wipe the whole CacheStorage or touch localStorage save data.
      if (registrationRef.current) {
        await registrationRef.current.update();
        if (registrationRef.current.waiting) {
          registrationRef.current.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
      if (updateSWRef.current) {
        await updateSWRef.current(true);
      }
    } catch {
      // Fall through to clean reload
    }

    reloadFreshPreservingSave(targetBuildId);
  }, []);

  const checkForUpdates = useCallback(
    async (options?: { manual?: boolean }) => {
      const manual = options?.manual ?? false;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (manual) {
          setSyncState('offline');
          if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
          feedbackTimerRef.current = window.setTimeout(() => setSyncState('idle'), 3000);
        }
        return false;
      }

      if (manual) {
        setSyncState('checking');
      }

      try {
        // 1. Check Service Worker manifest diff (downloads only changed files from server)
        if (registrationRef.current) {
          registrationRef.current.update().catch(() => {});
        } else if ('serviceWorker' in navigator) {
          navigator.serviceWorker
            .getRegistration()
            .then((reg) => {
              if (reg) {
                registrationRef.current = reg;
                reg.update().catch(() => {});
              }
            })
            .catch(() => {});
        }

        // 2. Read-only GET check of server /version.json (never sends any device data up)
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        });

        if (res.ok) {
          const data = (await res.json()) as Partial<VersionManifest>;
          if (data.buildId && data.buildId !== currentBuildId) {
            setLatestBuildId(data.buildId);
            setUpdateAvailable(true);

            const alreadyReloadedFor = (() => {
              try {
                return sessionStorage.getItem(AUTO_RELOAD_GUARD_KEY);
              } catch {
                return null;
              }
            })();

            // Download & activate changed bundles when not mid-match, or when manually clicked
            if (manual || (canAutoReloadRef.current && alreadyReloadedFor !== data.buildId)) {
              await applyUpdate(data.buildId);
              return true;
            }
            return true;
          }
        }

        // Also activate if a new SW revision is already waiting locally
        if (registrationRef.current?.waiting) {
          setUpdateAvailable(true);
          if (manual || canAutoReloadRef.current) {
            await applyUpdate();
            return true;
          }
          return true;
        }

        if (manual) {
          setSyncState('up-to-date');
          if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
          feedbackTimerRef.current = window.setTimeout(() => setSyncState('idle'), 2800);
        }
        return false;
      } catch {
        if (manual) {
          setSyncState('offline');
          if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
          feedbackTimerRef.current = window.setTimeout(() => setSyncState('idle'), 2800);
        }
        return false;
      }
    },
    [applyUpdate, currentBuildId]
  );

  useEffect(() => {
    // Clean up temporary _sync query param after a fresh sync reload
    if (typeof window !== 'undefined' && window.location.search.includes('_sync=')) {
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('_sync');
        window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
      } catch {
        // Ignore history API issues
      }
    }

    // Register Service Worker for one-way delta precaching
    let updateSW: ((reloadPage?: boolean) => Promise<void>) | null = null;
    try {
      updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setUpdateAvailable(true);
          if (canAutoReloadRef.current) {
            void applyUpdate();
          }
        },
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            registrationRef.current = registration;
            registration.update().catch(() => {});
          }
        },
      });
      updateSWRef.current = updateSW;
    } catch {
      // Safe fallback when SW is disabled in local/iframe previews
    }

    const onControllerChange = () => {
      if (isReloadingRef.current) return;
      if (canAutoReloadRef.current) {
        isReloadingRef.current = true;
        reloadFreshPreservingSave();
      } else {
        setUpdateAvailable(true);
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    }

    // Initial one-way update check on open
    void checkForUpdates();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates();
      }
    };
    const onFocus = () => {
      void checkForUpdates();
    };
    const onOnline = () => {
      void checkForUpdates();
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        void checkForUpdates();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    window.addEventListener('pageshow', onPageShow);

    // Periodic read-only check while app stays open & online (every 45s)
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void checkForUpdates();
      }
    }, 45_000);

    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('pageshow', onPageShow);
      window.clearInterval(intervalId);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, [applyUpdate, checkForUpdates]);

  const syncNow = useCallback(() => {
    void checkForUpdates({ manual: true });
  }, [checkForUpdates]);

  const applyPendingUpdate = useCallback(() => {
    void applyUpdate(latestBuildId ?? undefined);
  }, [applyUpdate, latestBuildId]);

  return {
    updateAvailable,
    syncState,
    syncNow,
    applyPendingUpdate,
  };
}
