/**
 * NotificationPermissionBanner.tsx
 *
 * Elderly-friendly sticky banner shown when browser notification permission
 * is 'default' (not yet asked). Large touch targets, clear language, dismissible.
 */

import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getPermissionState,
  requestPermission,
  type NotificationPermissionState,
} from '@/lib/notifications';

interface NotificationPermissionBannerProps {
  /** Called after permission is granted or denied, so parent can re-render. */
  onPermissionChange?: (state: NotificationPermissionState) => void;
}

export function NotificationPermissionBanner({
  onPermissionChange,
}: NotificationPermissionBannerProps) {
  const [permState, setPermState] = useState<NotificationPermissionState>(
    getPermissionState
  );
  const [dismissed, setDismissed] = useState(false);
  const [requesting, setRequesting] = useState(false);

  // Re-check on mount in case permission changed externally (e.g. user changed
  // browser settings). We schedule via a microtask so the setState call happens
  // outside the render phase, satisfying the react-hooks/set-state-in-effect rule.
  useEffect(() => {
    Promise.resolve().then(() => setPermState(getPermissionState()));
  }, []);

  // Don't render if: unsupported, already granted/denied, or user dismissed
  if (
    dismissed ||
    permState === 'unsupported' ||
    permState === 'granted' ||
    permState === 'denied'
  ) {
    return null;
  }

  async function handleEnable() {
    setRequesting(true);
    const result = await requestPermission();
    setPermState(result);
    onPermissionChange?.(result);
    setRequesting(false);
    if (result === 'granted' || result === 'denied') {
      // Auto-hide after decision
      setTimeout(() => setDismissed(true), 800);
    }
  }

  function handleDismiss() {
    setDismissed(true);
  }

  return (
    <div
      role="banner"
      aria-label="Enable medication reminders notification"
      className="
        sticky top-0 z-40 w-full
        bg-amber-500 dark:bg-amber-600
        text-white
        shadow-lg
        animate-in slide-in-from-top duration-300
      "
    >
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-4">
        {/* Icon */}
        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
          <Bell className="size-6 text-white" fill="white" strokeWidth={1.5} />
        </div>

        {/* Text */}
        <div className="flex-1 min-w-0">
          <p className="text-base font-bold leading-tight">
            Enable Medication Reminders
          </p>
          <p className="text-sm text-white/85 leading-snug mt-0.5">
            Get notified even when this tab is in the background
          </p>
        </div>

        {/* Enable button */}
        <Button
          onClick={handleEnable}
          disabled={requesting}
          className="
            flex-shrink-0
            h-12 px-5
            text-base font-bold
            rounded-xl
            bg-white text-amber-700
            hover:bg-amber-50
            active:scale-95
            transition-all duration-150
            shadow-md
            disabled:opacity-60
          "
          aria-label="Enable browser notifications for medication reminders"
        >
          {requesting ? 'Enabling…' : 'Enable'}
        </Button>

        {/* Dismiss */}
        <button
          onClick={handleDismiss}
          className="
            flex-shrink-0
            w-10 h-10
            rounded-full
            bg-white/15 hover:bg-white/30
            flex items-center justify-center
            transition-colors duration-150
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-amber-500
          "
          aria-label="Dismiss notification permission banner"
        >
          <X className="size-5 text-white" />
        </button>
      </div>
    </div>
  );
}
