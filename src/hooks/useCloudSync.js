import { useEffect, useRef, useState } from 'react';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/client';
import { normalizeState } from '../utils/storage';
import { mergeStates } from '../utils/syncMerge';

const PUSH_DEBOUNCE_MS = 700;
const META_KEY = 'ca-final-os-v1-sync-meta';
const CLIENT_KEY = 'ca-final-os-v1-client-id';
const STASH_KEY = 'ca-final-os-v1-stash';

// Sync status values (shown in the top bar and Data Manager):
//   'unavailable' | 'signed-out' | 'loading' | 'syncing' | 'synced' | 'offline' | 'error'
//
// How syncing works (so two browsers + the app always agree):
//  * The cloud holds ONE copy of your data, stamped with when it was saved
//    and which device saved it.
//  * Every device remembers (a) the stamp of the cloud copy it last matched
//    and (b) whether it has edits the cloud doesn't have yet ("dirty").
//  * A device that has NO unsynced edits always takes the cloud copy when
//    it is newer — so a freshly opened or freshly signed-in browser can
//    never overwrite your real data with blank data.
//  * A device that DOES have unsynced edits merges them with the newer
//    cloud copy item-by-item instead of overwriting it.
//  * A device ignores the echo of its own saves, so it never re-applies old
//    data on top of what you are typing.

function getClientId() {
  try {
    let id = localStorage.getItem(CLIENT_KEY);
    if (!id) {
      id = `c_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      localStorage.setItem(CLIENT_KEY, id);
    }
    return id;
  } catch {
    return `c_${Math.random().toString(36).slice(2)}`;
  }
}

function readMeta() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY)) || {};
  } catch {
    return {};
  }
}

function writeMeta(meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // storage full / blocked — sync still works for this session
  }
}

// Safety copy of local data right before it is replaced by the cloud copy.
function stash(state) {
  try {
    localStorage.setItem(STASH_KEY, JSON.stringify({ at: Date.now(), state }));
  } catch {
    // ignore
  }
}

export function useCloudSync(user, state, setState) {
  const [status, setStatus] = useState(db ? 'signed-out' : 'unavailable');
  const uid = user?.uid || null;

  const stateRef = useRef(state);
  stateRef.current = state;
  const initialStateRef = useRef(state); // the data loaded from this device at startup
  const appliedRef = useRef(null); // the last state object that CAME FROM the cloud
  const baseRef = useRef(null); // cloud payload at the last sync (for merging)
  const baseTsRef = useRef(0); // cloud stamp at the last sync
  const reconciledRef = useRef(false);
  const pushTimerRef = useRef(null);
  const clientId = useRef(getClientId()).current;

  const refFor = (id) => doc(db, 'users', id, 'appState', 'data');

  const clearPending = () => {
    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
  };

  const applyRemote = (remote) => {
    const payload = remote.payload || {};
    const normalized = normalizeState(payload);
    // A timer running on another device should keep running here too.
    const next = payload.stopwatch ? { ...normalized, stopwatch: { ...payload.stopwatch } } : normalized;
    appliedRef.current = next;
    baseRef.current = payload;
    baseTsRef.current = remote.updatedAt || 0;
    clearPending();
    writeMeta({ uid, baseUpdatedAt: remote.updatedAt || 0, dirty: false });
    setState(next);
  };

  const doPush = async () => {
    pushTimerRef.current = null;
    if (!db || !uid) return;
    const toPush = stateRef.current;
    const ts = Math.max(Date.now(), baseTsRef.current + 1);
    try {
      await setDoc(refFor(uid), { payload: toPush, updatedAt: ts, by: clientId });
      baseRef.current = toPush;
      baseTsRef.current = ts;
      // Only mark "clean" if nothing else was edited while this was sending.
      if (stateRef.current === toPush) writeMeta({ uid, baseUpdatedAt: ts, dirty: false });
    } catch (err) {
      console.error('Cloud sync: push failed', err);
      setStatus('error');
    }
  };

  const schedulePush = () => {
    clearPending();
    pushTimerRef.current = setTimeout(doPush, PUSH_DEBOUNCE_MS);
  };

  // A newer copy arrived from another device.
  const onRemote = (remote) => {
    const meta = readMeta();
    const hasUnsyncedEdits = meta.uid === uid && meta.dirty;
    if (!hasUnsyncedEdits) {
      applyRemote(remote);
      return;
    }
    // Both sides changed: merge item-by-item, then save the result.
    const merged = mergeStates(baseRef.current, stateRef.current, remote.payload || {});
    baseRef.current = remote.payload || {};
    baseTsRef.current = remote.updatedAt || 0;
    writeMeta({ uid, baseUpdatedAt: remote.updatedAt || 0, dirty: true, dirtySince: meta.dirtySince || Date.now() });
    setState(merged); // counts as a local edit -> gets pushed
  };

  // --- Sign-in / sign-out lifecycle: reconcile once, then listen live ---
  useEffect(() => {
    if (!db) {
      setStatus('unavailable');
      return;
    }
    if (!uid) {
      setStatus('signed-out');
      reconciledRef.current = false;
      return;
    }

    let cancelled = false;
    let unsubscribe = null;
    setStatus('loading');
    const ref = refFor(uid);

    (async () => {
      try {
        const snap = await getDoc(ref);
        if (cancelled) return;
        const meta = readMeta();
        const sameUser = meta.uid === uid;

        if (!snap.exists()) {
          // First time this account syncs: seed the cloud with this device's data.
          const ts = Date.now();
          await setDoc(ref, { payload: stateRef.current, updatedAt: ts, by: clientId });
          baseRef.current = stateRef.current;
          baseTsRef.current = ts;
          writeMeta({ uid, baseUpdatedAt: ts, dirty: false });
        } else {
          const remote = snap.data();
          const remoteTs = remote.updatedAt || 0;
          if (sameUser && meta.dirty) {
            if (remoteTs <= (meta.baseUpdatedAt || 0)) {
              // Nobody else saved since; this device's offline edits just go up.
              baseRef.current = remote.payload || null;
              baseTsRef.current = remoteTs;
              schedulePush();
            } else {
              onRemote(remote);
            }
          } else if (sameUser && remoteTs <= (meta.baseUpdatedAt || 0)) {
            // Already up to date.
            baseRef.current = remote.payload || null;
            baseTsRef.current = remoteTs;
          } else {
            // New sign-in on this device (or the cloud is newer) and there is
            // nothing unsynced here -> the cloud copy is the truth.
            if (!sameUser) stash(stateRef.current);
            applyRemote(remote);
          }
        }
      } catch (err) {
        console.error('Cloud sync: initial reconcile failed', err);
        if (!cancelled) setStatus('error');
      }

      if (cancelled) return;
      reconciledRef.current = true;
      if (readMeta().dirty && !pushTimerRef.current && uid === readMeta().uid) schedulePush();

      unsubscribe = onSnapshot(
        ref,
        { includeMetadataChanges: true },
        (snap) => {
          if (!snap.exists()) return;
          if (snap.metadata.hasPendingWrites) {
            setStatus(snap.metadata.fromCache ? 'offline' : 'syncing');
            return;
          }
          setStatus(snap.metadata.fromCache ? 'offline' : 'synced');
          const remote = snap.data();
          if (remote.by === clientId) return; // echo of our own save
          if ((remote.updatedAt || 0) <= baseTsRef.current) return; // nothing new
          onRemote(remote);
        },
        (err) => {
          console.error('Cloud sync: listener error', err);
          setStatus('error');
        }
      );
    })();

    return () => {
      cancelled = true;
      reconciledRef.current = false;
      clearPending();
      if (unsubscribe) unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  // --- A real edit on this device: mark it unsynced and send it soon ---
  useEffect(() => {
    if (!db || !uid) return;
    if (state === appliedRef.current || state === initialStateRef.current) return;
    // Changes the app makes by itself while it is still loading (before we
    // have compared with the cloud) are not your edits — counting them is
    // what let a freshly opened browser overwrite the cloud with blank data.
    if (!reconciledRef.current) return;
    const meta = readMeta();
    writeMeta({
      ...meta,
      uid,
      dirty: true,
      dirtySince: meta.dirty ? meta.dirtySince : Date.now(),
    });
    schedulePush();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, uid]);

  // Phones freeze a hidden tab within a second: send anything waiting right
  // away when the page is hidden, and retry when the page comes back or the
  // network returns.
  useEffect(() => {
    if (!db || !uid) return;
    const flush = () => {
      if (pushTimerRef.current) {
        clearPending();
        doPush();
      }
    };
    const retry = () => {
      const meta = readMeta();
      if (reconciledRef.current && meta.uid === uid && meta.dirty && !pushTimerRef.current) schedulePush();
    };
    const onVisibility = () => (document.visibilityState === 'hidden' ? flush() : retry());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    window.addEventListener('online', retry);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('online', retry);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  return status;
}
