/**
 * useVisibilityRecovery.ts
 *
 * Fires a callback whenever the tab becomes visible or the window regains focus.
 * This compensates for browser timer throttling (Chrome throttles background
 * setInterval to ~1/min), ensuring dose checks run immediately on resume.
 */

import { useEffect, useRef } from 'react';

/**
 * @param onRecover - Called when the tab becomes visible or window gains focus.
 *                    Should trigger an immediate dose-check / reschedule.
 */
export function useVisibilityRecovery(onRecover: () => void): void {
  // Keep a stable ref so we never need to re-register listeners when the
  // callback identity changes (e.g. due to parent re-renders).
  const callbackRef = useRef(onRecover);

  // Update the ref inside an effect (not during render) so the lint rule
  // react-hooks/refs is satisfied. The effect runs after every render,
  // keeping callbackRef.current always pointing to the latest callback.
  useEffect(() => {
    callbackRef.current = onRecover;
  }, [onRecover]);

  useEffect(() => {
    let lastRecoverTime = 0;
    const DEBOUNCE_MS = 500; // prevent double-fire on simultaneous events

    function recover() {
      const now = Date.now();
      if (now - lastRecoverTime < DEBOUNCE_MS) return;
      lastRecoverTime = now;
      callbackRef.current();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        recover();
      }
    }

    function handleFocus() {
      recover();
    }

    // Page Visibility API — fires when tab is switched back to
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Window focus — fires when the browser window itself regains focus
    window.addEventListener('focus', handleFocus);

    // Also recover when the page is shown after being in bfcache (back/forward)
    window.addEventListener('pageshow', recover);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pageshow', recover);
    };
  }, []); // empty deps — stable via ref
}
