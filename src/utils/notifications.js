import { isNative } from './native';

const TIMER_TAG = 'ca-final-os-study-timer';
const PERMISSION_ASKED_KEY = 'ca-final-os-notif-asked';

export const notificationsSupported =
  isNative || (typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator);

// Inside the Android app the browser Notification API doesn't exist, so the
// study-timer notification uses the phone's native notifications instead.
const NATIVE_ID = 4242;
async function nativePlugin() {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  return LocalNotifications;
}

let swRegistration = null;

// Registers the service worker once. Safe to call repeatedly — later calls
// just return the same registration. Silently does nothing on browsers
// without support (e.g. some in-app browsers) — the rest of the app never
// depends on this succeeding.
export async function ensureServiceWorker() {
  if (!notificationsSupported) return null;
  if (swRegistration) return swRegistration;
  try {
    swRegistration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    return swRegistration;
  } catch (err) {
    console.warn('Service worker registration failed — timer notifications will be unavailable.', err);
    return null;
  }
}

// Only ever prompts once per browser (repeatedly asking after a "no" is
// both against notification-permission best practice and just annoying).
// Call this from a real user action (e.g. starting a timer), never on load.
export async function requestNotificationPermissionOnce() {
  if (!notificationsSupported) return 'unsupported';
  if (isNative) {
    try {
      const LN = await nativePlugin();
      const cur = await LN.checkPermissions();
      if (cur.display === 'granted') return 'granted';
      if (localStorage.getItem(PERMISSION_ASKED_KEY)) return cur.display;
      localStorage.setItem(PERMISSION_ASKED_KEY, '1');
      return (await LN.requestPermissions()).display;
    } catch {
      return 'denied';
    }
  }
  if (Notification.permission !== 'default') return Notification.permission;
  if (localStorage.getItem(PERMISSION_ASKED_KEY)) return Notification.permission;
  localStorage.setItem(PERMISSION_ASKED_KEY, '1');
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function notificationPermissionState() {
  if (!notificationsSupported) return 'unsupported';
  if (isNative) return 'granted';
  return Notification.permission;
}

// Shows (or updates, via a shared tag — Android/Chrome replaces rather than
// stacking) a notification reflecting the current timer state. Silently
// no-ops if permission isn't granted or the service worker isn't ready.
export async function showTimerNotification({ title, body }) {
  if (isNative) {
    try {
      const LN = await nativePlugin();
      if ((await LN.checkPermissions()).display !== 'granted') return;
      await LN.schedule({
        notifications: [{ id: NATIVE_ID, title, body, ongoing: true, autoCancel: false, smallIcon: 'ic_stat_cap', largeIcon: 'ic_notif_large' }],
      });
    } catch (err) {
      console.warn('Could not show timer notification.', err);
    }
    return;
  }
  if (!notificationsSupported || Notification.permission !== 'granted') return;
  const reg = await ensureServiceWorker();
  if (!reg) return;
  try {
    await reg.showNotification(title, {
      body,
      tag: TIMER_TAG,
      renotify: false,
      silent: true,
      icon: `${import.meta.env.BASE_URL}favicon.svg`,
      badge: `${import.meta.env.BASE_URL}favicon.svg`,
    });
  } catch (err) {
    console.warn('Could not show timer notification.', err);
  }
}

export async function clearTimerNotification() {
  if (isNative) {
    try {
      const LN = await nativePlugin();
      await LN.cancel({ notifications: [{ id: NATIVE_ID }] });
      await LN.removeAllDeliveredNotifications();
    } catch {
      // nothing to clear
    }
    return;
  }
  if (!notificationsSupported) return;
  const reg = await ensureServiceWorker();
  if (!reg) return;
  try {
    const existing = await reg.getNotifications({ tag: TIMER_TAG });
    existing.forEach((n) => n.close());
  } catch {
    // Nothing to clean up, or unsupported — fine either way.
  }
}
