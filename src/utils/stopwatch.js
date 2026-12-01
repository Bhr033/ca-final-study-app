import { useEffect, useState } from 'react';
import { defaultStopwatch } from '../data/seedData';

// All functions here are pure: they take a stopwatch state object and return
// a new one. Components call these and feed the result into setState —
// keeps the same pattern as the rest of the app (no context, no singleton).
//
// Besides total elapsed time, we also keep a list of completed "segments"
// (start/end clock timestamps) for the current session. That's what lets us
// later answer "which hours of the day was I actually studying" for the
// hourly heatmaps — a single accumulatedMs total can't answer that, but a
// list of real start/end times can.

export function getElapsedMs(stopwatch) {
  if (!stopwatch || !stopwatch.active) return 0;
  const running = stopwatch.running && stopwatch.startedAt ? Date.now() - stopwatch.startedAt : 0;
  return stopwatch.accumulatedMs + running;
}

// Time of the last timer started ON THIS DEVICE (used to open the timer screen
// only for timers you start here, not ones synced from another device).
export const localStart = { at: 0 };

export function startStopwatch(subjectId, chapterId = null) {
  localStart.at = Date.now();
  return {
    active: true,
    running: true,
    subjectId,
    chapterId,
    startedAt: Date.now(),
    accumulatedMs: 0,
    segments: [],
  };
}

export function pauseStopwatch(stopwatch) {
  if (!stopwatch.active || !stopwatch.running) return stopwatch;
  const now = Date.now();
  const start = stopwatch.startedAt || now;
  return {
    ...stopwatch,
    running: false,
    startedAt: null,
    accumulatedMs: stopwatch.accumulatedMs + (now - start),
    segments: [...(stopwatch.segments || []), { start, end: now }],
  };
}

export function resumeStopwatch(stopwatch) {
  if (!stopwatch.active || stopwatch.running) return stopwatch;
  return { ...stopwatch, running: true, startedAt: Date.now() };
}

export function resetStopwatch() {
  return { ...defaultStopwatch, segments: [] };
}

// All segments for the current session, including the still-running one
// (finalized as if it ended right now).
export function getSegments(stopwatch) {
  if (!stopwatch?.active) return [];
  const segs = [...(stopwatch.segments || [])];
  if (stopwatch.running && stopwatch.startedAt) {
    segs.push({ start: stopwatch.startedAt, end: Date.now() });
  }
  return segs;
}

// Distributes a session's segments across local hour-of-day buckets, e.g.
// a 14:45–15:15 segment contributes 15 minutes to both the 14 and 15 buckets.
// Used to build the "what time of day do I actually study" heatmaps.
export function getHourBuckets(stopwatch) {
  const buckets = {};
  getSegments(stopwatch).forEach(({ start, end }) => {
    let cursor = start;
    while (cursor < end) {
      const d = new Date(cursor);
      const hour = d.getHours();
      const boundary = new Date(d);
      boundary.setMinutes(0, 0, 0);
      boundary.setHours(hour + 1);
      const segEnd = Math.min(end, boundary.getTime());
      const minutes = (segEnd - cursor) / 60000;
      buckets[hour] = (buckets[hour] || 0) + minutes;
      cursor = segEnd;
    }
  });
  return buckets;
}

// Rounds to the nearest minute for a sane, non-jittery hours value, and
// returns null if the session was too short to be worth logging (<1 min).
export function completedHours(stopwatch) {
  const ms = getElapsedMs(stopwatch);
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return null;
  return Math.round((minutes / 60) * 100) / 100;
}

// Everything needed to build a studyLog entry from the current session, or
// null if it was too short to be worth saving. Centralized so every place
// that can "Complete" a timer (chapter row, the floating bar, Daily Planner)
// produces identical log entries.
export function buildCompletionLog(stopwatch) {
  const hours = completedHours(stopwatch);
  if (!hours) return null;
  return {
    subjectId: stopwatch.subjectId,
    chapterId: stopwatch.chapterId,
    hours,
    hourBuckets: getHourBuckets(stopwatch),
  };
}

export function formatElapsed(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// Live-updating elapsed time for display. Only ticks (re-renders) while the
// stopwatch is actually running; a paused session renders once and sits still.
export function useElapsedMs(stopwatch) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!stopwatch?.active || !stopwatch?.running) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [stopwatch?.active, stopwatch?.running, stopwatch?.startedAt]);
  return getElapsedMs(stopwatch);
}
