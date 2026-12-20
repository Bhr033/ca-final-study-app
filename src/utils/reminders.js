import { isNative } from './native';

// "Time to study" reminders every 2 hours (Android app only).
// Scheduled as repeating daily notifications at fixed hours (e.g. 8, 10, 12 …),
// so they keep firing even when the app is closed.
const KEY = 'ca-final-os-reminders';
const CHANNEL_ID = 'study-reminders-v2';
const BASE_ID = 5000; // ids 5000–5023, one per hour of the day
const MESSAGES = [
  'Time to study! Open a chapter and start a timer.',
  'Quick check: what is your next chapter? Start now.',
  'Stand up, drink water, then back to studying.',
  'Every hour counts. Log your study time in the app.',
  'Pick one pending chapter and finish it today.',
];

export const reminderSupported = isNative;

export function getReminderPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p && typeof p.enabled === 'boolean') return { enabled: p.enabled, start: +p.start, end: +p.end };
  } catch { /* use defaults */ }
  return { enabled: true, start: 8, end: 22 };
}

export function saveReminderPrefs(prefs) {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
}

// Own channel so reminders always play the phone's notification sound.
async function ensureChannel(LN) {
  await LN.createChannel({ id: CHANNEL_ID, name: 'Study reminders', description: 'Reminds you to study every 2 hours', importance: 4, visibility: 1, vibration: true });
}

// Shows a sample notification in about 3 seconds. Returns 'sent' | 'denied' | 'unsupported'.
export async function sendTestNotification() {
  if (!isNative) return 'unsupported';
  try {
    const { LocalNotifications: LN } = await import('@capacitor/local-notifications');
    let perm = (await LN.checkPermissions()).display;
    if (perm !== 'granted') perm = (await LN.requestPermissions()).display;
    if (perm !== 'granted') return 'denied';
    await ensureChannel(LN);
    await LN.schedule({
      notifications: [{
        id: BASE_ID - 1,
        title: 'CA Final Study',
        body: 'This is a test notification. Your reminders will look like this.',
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_cap',
        largeIcon: 'ic_notif_large',
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
      }],
    });
    return 'sent';
  } catch (err) {
    console.warn('Could not send test notification.', err);
    return 'denied';
  }
}

// Cancels the old reminders and schedules the current ones. Returns
// 'scheduled' | 'off' | 'denied' | 'unsupported'.
export async function applyReminders() {
  if (!isNative) return 'unsupported';
  try {
    const { LocalNotifications: LN } = await import('@capacitor/local-notifications');
    const ids = Array.from({ length: 24 }, (_, h) => ({ id: BASE_ID + h }));
    await LN.cancel({ notifications: ids });
    const prefs = getReminderPrefs();
    if (!prefs.enabled) return 'off';
    let perm = (await LN.checkPermissions()).display;
    if (perm !== 'granted') perm = (await LN.requestPermissions()).display;
    if (perm !== 'granted') return 'denied';
    await ensureChannel(LN);
    const notifications = [];
    for (let h = prefs.start, i = 0; h <= prefs.end; h += 2, i++) {
      notifications.push({
        id: BASE_ID + h,
        title: 'CA Final Study',
        body: MESSAGES[i % MESSAGES.length],
        channelId: CHANNEL_ID,
        smallIcon: 'ic_stat_cap',
        largeIcon: 'ic_notif_large',
        schedule: { on: { hour: h, minute: 0 }, allowWhileIdle: true },
      });
    }
    if (notifications.length) await LN.schedule({ notifications });
    return 'scheduled';
  } catch (err) {
    console.warn('Could not schedule study reminders.', err);
    return 'denied';
  }
}
