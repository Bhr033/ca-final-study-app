import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Button, Label, Select } from './shared/FormControls';
import { applyReminders, sendTestNotification, getReminderPrefs, reminderSupported, saveReminderPrefs } from '../utils/reminders';

const hourLabel = (h) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? 'AM' : 'PM'}`;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

// Body of the "Study reminders" card (Android app only).
export default function ReminderPanel() {
  const [prefs, setPrefs] = useState(getReminderPrefs);
  const [msg, setMsg] = useState('');

  if (!reminderSupported) {
    return <p className="text-sm text-ink-300">Reminders work inside the Android app. Install the app to get a study reminder every 2 hours.</p>;
  }

  const save = async (next) => {
    setPrefs(next);
    saveReminderPrefs(next);
    const r = await applyReminders();
    setMsg(
      r === 'scheduled' ? 'Saved. You will get a reminder every 2 hours between these times.'
        : r === 'off' ? 'Reminders are off.'
        : 'Notifications are blocked. Allow notifications for this app in your phone settings.'
    );
  };

  const end = Math.max(prefs.start, prefs.end);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Button variant={prefs.enabled ? 'primary' : 'ghost'} onClick={() => save({ ...prefs, enabled: !prefs.enabled })}>
          <Bell size={15} /> {prefs.enabled ? 'Reminders: ON' : 'Reminders: OFF'}
        </Button>
        <div>
          <Label>From</Label>
          <Select value={prefs.start} onChange={(e) => save({ ...prefs, start: +e.target.value, end: Math.max(+e.target.value, prefs.end) })}>
            {HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </Select>
        </div>
        <div>
          <Label>Until</Label>
          <Select value={end} onChange={(e) => save({ ...prefs, end: +e.target.value })}>
            {HOURS.filter((h) => h >= prefs.start).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </Select>
        </div>
      </div>
      <Button variant="ghost" onClick={async () => {
        const r = await sendTestNotification();
        setMsg(r === 'sent' ? 'Test notification will appear in about 3 seconds. Pull down your notification bar.' : 'Notifications are blocked. Allow notifications for this app in your phone settings.');
      }}>
        <Bell size={15} /> Test check notification
      </Button>
      {msg && <p className="text-xs text-ink-500">{msg}</p>}
    </div>
  );
}
