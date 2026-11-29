import { useEffect, useRef } from 'react';
import { getElapsedMs, formatElapsed } from '../utils/stopwatch';
import {
  requestNotificationPermissionOnce,
  showTimerNotification,
  clearTimerNotification,
} from '../utils/notifications';

const UPDATE_INTERVAL_MS = 30000;

// Keeps a mobile-style notification visible for as long as any study timer
// is running (started from Command Center, Subject Tracker, or the Daily
// Planner) so it's obvious a session is in progress even if the phone
// locks or the person switches to another app. This is best-effort: it
// relies on the browser's Notification + Service Worker APIs, which work
// well on Android Chrome (including installed-to-home-screen), but iOS
// Safari restricts background notifications from websites more heavily.
export function useTimerNotification(stopwatch, subjects) {
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!stopwatch?.active) {
      clearTimerNotification();
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    const subject = subjects.find((s) => s.id === stopwatch.subjectId);
    const chapter = subject?.chapters.find((c) => c.id === stopwatch.chapterId);
    const subjectLabel = subject ? `${subject.shortName} — ${subject.name}` : 'Study session';

    const update = () => {
      const elapsed = formatElapsed(getElapsedMs(stopwatch));
      const status = stopwatch.running ? 'Studying' : 'Paused';
      showTimerNotification({
        title: `⏱ ${status} · ${elapsed}`,
        body: chapter ? `${subjectLabel} — ${chapter.name}` : subjectLabel,
      });
    };

    (async () => {
      await requestNotificationPermissionOnce();
      update();
    })();

    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(update, UPDATE_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopwatch?.active, stopwatch?.running, stopwatch?.subjectId, stopwatch?.chapterId, stopwatch?.startedAt]);
}
