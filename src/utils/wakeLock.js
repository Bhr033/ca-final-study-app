import { useEffect, useRef } from 'react';

// Keeps the device screen from auto-locking/dimming while active. Supported
// on Chrome/Edge/Android and recent Safari; on browsers without the API it
// silently does nothing — the timer still works, the screen may just sleep
// on its own like normal.
//
// The lock is automatically released by the browser whenever the tab is
// backgrounded (e.g. switching apps), so this also re-acquires it on
// visibilitychange if the person comes back while still on this screen.
export function useWakeLock(enabled) {
  const lockRef = useRef(null);

  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return;

    let cancelled = false;

    const acquire = async () => {
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (cancelled) {
          lock.release().catch(() => {});
          return;
        }
        lockRef.current = lock;
      } catch {
        // Permission denied, unsupported in this context, or battery saver
        // mode blocking it — nothing more we can do; fail silently.
      }
    };

    acquire();

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !lockRef.current) acquire();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (lockRef.current) {
        lockRef.current.release().catch(() => {});
        lockRef.current = null;
      }
    };
  }, [enabled]);
}
