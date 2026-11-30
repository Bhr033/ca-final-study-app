// Merging used when two devices changed things at nearly the same time.
// It is a "3-way" merge: we know what the data looked like at the last sync
// (base), what this device has now (local), and what the other device
// saved (remote). For every item (a study log, a chapter, a test, ...):
//   - only the other device changed it  -> take the other device's version
//   - only this device changed it       -> keep this device's version
//   - both changed the same item        -> this device's version wins
// Items added on either side are kept; items deleted on one side stay
// deleted unless the other side edited them.

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const LIST_KEYS = {
  studyLog: 'id',
  dailyTasks: 'id',
  weeklyTargets: 'id',
  monthlyTargets: 'id',
  mockTests: 'id',
  burndownHistory: 'date',
};

function toMap(list, key) {
  const m = new Map();
  (Array.isArray(list) ? list : []).forEach((item, i) => m.set(item?.[key] ?? `__${i}`, item));
  return m;
}

export function mergeById(base, local, remote, key = 'id', resolveBoth) {
  const b = toMap(base, key);
  const l = toMap(local, key);
  const r = toMap(remote, key);
  const out = [];
  const seen = new Set();

  const decide = (id) => {
    const bi = b.get(id);
    const li = l.get(id);
    const ri = r.get(id);
    if (li !== undefined && ri !== undefined) {
      if (resolveBoth) return resolveBoth(bi, li, ri);
      if (bi !== undefined && eq(li, bi)) return ri; // only remote changed
      return li; // local changed (or both) -> local wins
    }
    if (li !== undefined) {
      // remote doesn't have it: remote deleted it, or local just added it
      if (bi !== undefined && eq(li, bi)) return undefined;
      return li;
    }
    if (ri !== undefined) {
      // local doesn't have it: local deleted it, or remote just added it
      if (bi !== undefined && eq(ri, bi)) return undefined;
      return ri;
    }
    return undefined;
  };

  for (const id of [...r.keys(), ...l.keys()]) {
    if (seen.has(id)) continue;
    seen.add(id);
    const v = decide(id);
    if (v !== undefined) out.push(v);
  }
  return out;
}

function mergeSubject(base, local, remote) {
  const { chapters: bc, ...bMeta } = base || {};
  const { chapters: lc, ...lMeta } = local;
  const { chapters: rc, ...rMeta } = remote;
  const meta = base && eq(lMeta, bMeta) ? rMeta : lMeta;
  return { ...meta, chapters: mergeById(bc, lc, rc, 'id') };
}

// Plain objects (like settings) are merged field by field.
function mergeObject(base, local, remote) {
  const out = { ...remote };
  for (const k of new Set([...Object.keys(remote || {}), ...Object.keys(local || {})])) {
    let v;
    if (base && eq(local?.[k], base[k])) v = remote?.[k];
    else v = local?.[k] !== undefined ? local[k] : remote?.[k];
    if (v === undefined) delete out[k];
    else out[k] = v;
  }
  return out;
}

export function mergeStates(base, local, remote) {
  const b = base || null;
  const out = { ...remote };
  const keys = new Set([...Object.keys(remote || {}), ...Object.keys(local || {})]);
  for (const k of keys) {
    let v;
    if (k === 'subjects') {
      v = mergeById(b?.subjects, local.subjects, remote.subjects, 'id', mergeSubject);
    } else if (k === 'settings') {
      v = mergeObject(b?.settings, local.settings, remote.settings);
    } else if (LIST_KEYS[k]) {
      v = mergeById(b?.[k], local[k], remote[k], LIST_KEYS[k]);
    } else if (b && eq(local[k], b[k])) {
      v = remote[k];
    } else {
      v = local[k] !== undefined ? local[k] : remote[k];
    }
    if (v === undefined) delete out[k];
    else out[k] = v;
  }
  return out;
}
