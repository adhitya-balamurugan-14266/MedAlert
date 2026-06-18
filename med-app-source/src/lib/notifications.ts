/**
 * notifications.ts — Browser Notification API wrapper.
 *
 * Handles permission requests, shows notifications when the tab is hidden,
 * and provides guards so callers never need to check permission themselves.
 */

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

/** Returns current permission state, or 'unsupported' if the API is unavailable. */
export function getPermissionState(): NotificationPermissionState {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission as NotificationPermissionState;
}

/** True if we can show notifications right now. */
export function canNotify(): boolean {
  return getPermissionState() === 'granted';
}

/**
 * Request notification permission from the user.
 * Must be called from a user-gesture handler.
 * Returns the resulting permission state.
 */
export async function requestPermission(): Promise<NotificationPermissionState> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';

  try {
    const result = await Notification.requestPermission();
    return result as NotificationPermissionState;
  } catch {
    return 'denied';
  }
}

/**
 * Show a browser notification for a due medication dose.
 * Only fires when the tab is hidden (no need to interrupt if user is watching).
 * Safe to call even if permission is not granted — will silently no-op.
 */
export function showMedicationNotification(
  medicationName: string,
  dosage: string,
  doseLabel: string,
  scheduledTime: string
): void {
  if (!canNotify()) return;

  // Only show when tab is hidden — the in-app overlay handles the visible case
  if (document.visibilityState === 'visible') return;

  const formattedTime = formatTime(scheduledTime);

  try {
    const notification = new Notification(`💊 Time for ${medicationName}`, {
      body: `${doseLabel} dose · ${dosage} · Scheduled ${formattedTime}`,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: `med-${medicationName}-${scheduledTime}`, // deduplicate
      requireInteraction: true, // stays until user interacts (desktop)
      silent: false,
    });

    // Auto-close after 60 seconds if not interacted with
    const closeTimer = setTimeout(() => notification.close(), 60_000);

    notification.addEventListener('click', () => {
      clearTimeout(closeTimer);
      window.focus();
      notification.close();
    });

    notification.addEventListener('close', () => {
      clearTimeout(closeTimer);
    });
  } catch {
    // Notification constructor can throw in some environments — silent fail
  }
}

/**
 * Show a persistent "missed dose" notification.
 */
export function showMissedDoseNotification(
  medicationName: string,
  doseLabel: string
): void {
  if (!canNotify()) return;

  try {
    const notification = new Notification(`⚠️ Missed dose: ${medicationName}`, {
      body: `You missed your ${doseLabel} dose. Please check the app.`,
      tag: `missed-${medicationName}-${doseLabel}`,
      requireInteraction: false,
    });

    setTimeout(() => notification.close(), 30_000);
  } catch {
    // silent fail
  }
}

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}
