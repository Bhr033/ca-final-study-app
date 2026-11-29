import { useEffect, useRef, useState } from 'react';
import { emptyState, defaultStopwatch } from '../data/seedData';

const STORAGE_KEY = 'ca-final-os-v1';
const LAST_CHANGE_KEY = 'ca-final-os-v1-last-change';

const DEFAULT_TEST = { done: false, marks: null, maxMarks: 25, date: null };

// Merge saved data with the default shape so new fields added in future
// updates (like per-subject notes, homework sums, the stopwatch) don't crash
// old saves, and so anything imported from an older backup file gets safely
// filled in too. Saved values always win — this only ever fills in what's
// *missing*.
export function normalizeState(saved) {
  if (!saved) return structuredClone(emptyState);

  const subjects =
    Array.isArray(saved.subjects) && saved.subjects.length
      ? saved.subjects.map((s) => ({
          notes: '',
          ...s,
          chapters: Array.isArray(s.chapters)
            ? s.chapters.map((c) => ({
                sm: false,
                facultyNotes: false,
                qb: false,
                r1: false,
                r2: false,
                r3: false,
                notes: '',
                hwTotal: 0,
                hwDone: 0,
                ...c,
                t1: { ...DEFAULT_TEST, ...(c.t1 || {}) },
                t2: { ...DEFAULT_TEST, ...(c.t2 || {}) },
              }))
            : [],
        }))
      : structuredClone(emptyState.subjects);

  // A stopwatch left "active" from a previous browser session (e.g. the tab
  // was closed mid-timer) shouldn't silently keep ticking in the background
  // math — but we also don't want to throw away a paused session. Running
  // segments just get folded into accumulatedMs (and the segments list) as
  // of now, then paused.
  const savedSw = saved.stopwatch;
  let stopwatch = { ...defaultStopwatch, ...(savedSw || {}) };
  if (stopwatch.active && stopwatch.running && stopwatch.startedAt) {
    const now = Date.now();
    stopwatch = {
      ...stopwatch,
      running: false,
      startedAt: null,
      accumulatedMs: stopwatch.accumulatedMs + (now - stopwatch.startedAt),
      segments: [...(stopwatch.segments || []), { start: stopwatch.startedAt, end: now }],
    };
  }

  return {
    ...structuredClone(emptyState),
    ...saved,
    settings: { ...emptyState.settings, ...(saved.settings || {}) },
    subjects,
    stopwatch,
  };
}

function hydrate(saved) {
  return normalizeState(saved);
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return hydrate(null);
    return hydrate(JSON.parse(raw));
  } catch (err) {
    console.error('Could not read saved data, starting fresh.', err);
    return hydrate(null);
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.localStorage.setItem(LAST_CHANGE_KEY, String(Date.now()));
    return true;
  } catch (err) {
    console.error('Could not save data.', err);
    return false;
  }
}

// A plain (non-JSON) timestamp of the last time this browser's data was
// saved, used only to decide — the moment you first sign in on a device —
// whether this browser's copy or the cloud's copy is more recent. Kept
// separate from the app's own JSON blob so reading it never requires
// parsing the (potentially large) saved state.
export function getLastLocalChangeAt() {
  try {
    const raw = window.localStorage.getItem(LAST_CHANGE_KEY);
    return raw ? Number(raw) : 0;
  } catch {
    return 0;
  }
}

export function clearState() {
  window.localStorage.removeItem(STORAGE_KEY);
}

// Debounced auto-save hook: keeps state in React, writes to localStorage
// shortly after every change so typing doesn't thrash disk I/O.
export function usePersistentState() {
  const [state, setState] = useState(loadState);
  const [savedAt, setSavedAt] = useState(null);
  const timer = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      const ok = saveState(state);
      if (ok) setSavedAt(new Date());
    }, 300);
    return () => clearTimeout(timer.current);
  }, [state]);

  // Mobile browsers can freeze or fully kill a backgrounded tab's JS within
  // a second or two — long before this hook's own 300ms debounce timer (or
  // the cloud-sync push's longer one) gets a chance to fire. That's exactly
  // what happens when someone stops a study timer and immediately locks
  // their phone or switches apps: the debounced save never runs, so the
  // session never even reaches localStorage, let alone the cloud. Flushing
  // immediately the instant the page is about to be hidden/closed closes
  // that gap.
  useEffect(() => {
    const flush = () => {
      if (!timer.current) return; // nothing pending, nothing to do
      clearTimeout(timer.current);
      timer.current = null;
      const ok = saveState(stateRef.current);
      if (ok) setSavedAt(new Date());
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  return [state, setState, savedAt];
}

export const STORAGE_KEY_NAME = STORAGE_KEY;
