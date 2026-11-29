import { useEffect, useRef, useState } from 'react';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/client';
import { getLastLocalChangeAt } from '../utils/storage';

const PUSH_DEBOUNCE_MS = 1200;

// Sync status values and what each one means for the UI:
//   'unavailable'  — Firebase isn't configured in this build (no .env). Not an error.
//   'signed-out'   — configured, but nobody's signed in. The only state that should ever read as "off".
//   'loading'      — signed in, reconciling local vs cloud for the first time this session.
//   'syncing'      — a local change is actively being written to the server right now.
//   'synced'       — signed in, up to date, nothing pending.
//   'offline'      — signed in, working from local cache because there's no network right now;
//                    changes are queued and will sync automatically once back online.
//   'error'        — a sync operation failed (shown, but never silently downgraded to "off").
export function useCloudSync(user, state, setState) {
  const [status, setStatus] = useState(db ? 'signed-out' : 'unavailable');
  const applyingRemoteRef = useRef(false);
  const pushTimerRef = useRef(null);
  const reconciledRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // --- Sign-in / sign-out lifecycle: reconcile once, then subscribe live ---
  useEffect(() => {
    if (!db) {
      setStatus('unavailable');
      return;
    }
    if (!user) {
      setStatus('signed-out');
      reconciledRef.current = false;
      return;
    }

    let cancelled = false;
    let unsubscribe = null;
    setStatus('loading');
    const ref = doc(db, 'users', user.uid, 'appState', 'data');

    (async () => {
      try {
        const snap = await getDoc(ref);
        if (cancelled) return;

        if (!snap.exists()) {
          // First time this account has ever synced — seed the cloud with
          // whatever's on this device right now.
          await setDoc(ref, { payload: stateRef.current, updatedAt: Date.now() });
        } else {
          const remote = snap.data();
          const localChangedAt = getLastLocalChangeAt();
          if ((remote.updatedAt || 0) > localChangedAt) {
            // The cloud has something newer than this browser has ever
            // seen (e.g. synced from another device) — pull it down.
            applyingRemoteRef.current = true;
            setState(remote.payload);
          } else {
            // This browser is at least as current as the cloud — push up.
            await setDoc(ref, { payload: stateRef.current, updatedAt: Date.now() });
          }
        }
      } catch (err) {
        console.error('Cloud sync: initial reconcile failed', err);
        if (!cancelled) setStatus('error');
      }

      if (cancelled) return;
      reconciledRef.current = true;

      unsubscribe = onSnapshot(
        ref,
        { includeMetadataChanges: true },
        (snap) => {
          if (!snap.exists()) return;
          const remote = snap.data();

          if (snap.metadata.hasPendingWrites) {
            // A write from this device is in flight. If it hasn't even
            // reached the local cache confirmation yet, still call it
            // "syncing" (not "offline") — only genuinely queued-with-no-
            // network writes should read as offline.
            setStatus(snap.metadata.fromCache ? 'offline' : 'syncing');
            return;
          }

          // A confirmed, server-acknowledged snapshot. If it didn't
          // originate from this tab's own last push, apply it locally.
          const localChangedAt = getLastLocalChangeAt();
          if ((remote.updatedAt || 0) > localChangedAt + 500) {
            applyingRemoteRef.current = true;
            setState(remote.payload);
          }
          setStatus(snap.metadata.fromCache ? 'offline' : 'synced');
        },
        (err) => {
          console.error('Cloud sync: listener error', err);
          setStatus('error');
        }
      );
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  // --- Push local changes up, debounced, skipping remote-triggered ones ---
  useEffect(() => {
    if (!db || !user || !reconciledRef.current) return;
    if (applyingRemoteRef.current) {
      applyingRemoteRef.current = false;
      return;
    }

    if (pushTimerRef.current) clearTimeout(pushTimerRef.current);
    pushTimerRef.current = setTimeout(async () => {
      pushTimerRef.current = null;
      try {
        const ref = doc(db, 'users', user.uid, 'appState', 'data');
        await setDoc(ref, { payload: state, updatedAt: Date.now() });
      } catch (err) {
        console.error('Cloud sync: push failed', err);
        setStatus('error');
      }
    }, PUSH_DEBOUNCE_MS);

    return () => clearTimeout(pushTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, user?.uid]);

  // Same mobile-lifecycle problem as the local save: a phone getting locked
  // or the app getting switched away from can freeze/kill this tab's JS
  // well inside the debounce window above, so a pending cloud push might
  // never actually get sent — the session saves locally on that phone but
  // never reaches Firestore, so no other device ever sees it. The moment
  // the page is about to go hidden, send whatever push is currently queued
  // right away instead of waiting out the debounce.
  useEffect(() => {
    if (!db || !user) return;

    const flushPush = () => {
      if (!pushTimerRef.current) return; // nothing queued right now
      clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
      const ref = doc(db, 'users', user.uid, 'appState', 'data');
      // Fire-and-forget: pages being hidden/unloaded can't reliably await a
      // network round-trip anyway. Firestore's IndexedDB persistence queues
      // this write durably even if it doesn't finish before the tab is
      // actually killed a moment later.
      setDoc(ref, { payload: stateRef.current, updatedAt: Date.now() }).catch((err) => {
        console.error('Cloud sync: flush push failed', err);
      });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPush();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flushPush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flushPush);
    };
  }, [user?.uid]);

  return status;
}
