// All "ISO" dates in this app are date-only strings like "2026-06-25" with
// NO time-of-day or timezone component.
//
// IMPORTANT: every date helper below does its math using Date.UTC(...) as a
// neutral calendar grid, and reads results back with the getUTC* methods.
// We deliberately never let a date-only string round-trip through a Date
// object's *local* getters/toISOString — that mix is what causes the classic
// "date is off by one" bug for anyone in a timezone ahead of UTC (e.g. India,
// UTC+5:30): a Date built at local midnight for "tomorrow" is still
// "yesterday evening" in UTC, so calling .toISOString() on it quietly goes
// back a day. That bug is what broke the study streak and made past/future
// days in the Daily Planner look empty.
//
// The one deliberate exception is todayISO(), which must reflect the user's
// own wall-clock date, so it reads LOCAL fields on purpose.

const DAY = 24 * 60 * 60 * 1000;

const toParts = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
};

const utcDate = (iso) => {
  const { y, m, d } = toParts(iso);
  return new Date(Date.UTC(y, m - 1, d));
};

const fromUtcDate = (d) => {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const todayISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const parseDate = (iso) => {
  if (!iso) return null;
  const d = utcDate(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const daysBetween = (fromISO, toISO) => {
  const a = parseDate(fromISO);
  const b = parseDate(toISO);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / DAY);
};

export const daysUntil = (iso) => daysBetween(todayISO(), iso);

export const formatDateLong = (iso) => {
  const d = parseDate(iso);
  if (!d) return '—';
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

export const formatDateShort = (iso) => {
  const d = parseDate(iso);
  if (!d) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
};

export const addDays = (iso, n) => {
  const d = utcDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtcDate(d);
};

export const startOfWeek = (iso) => {
  const d = utcDate(iso || todayISO());
  const day = d.getUTCDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day; // ISO week starts Monday
  d.setUTCDate(d.getUTCDate() + diff);
  return fromUtcDate(d);
};

// Sunday-start week (the convention used on the Weekly Review page).
export const startOfWeekSunday = (iso) => {
  const d = utcDate(iso || todayISO());
  const day = d.getUTCDay(); // 0 = Sunday already, so no offset needed
  d.setUTCDate(d.getUTCDate() - day);
  return fromUtcDate(d);
};

export const startOfMonth = (iso) => {
  const { y, m } = toParts(iso || todayISO());
  return `${y}-${String(m).padStart(2, '0')}`;
};

export const monthLabel = (yyyymm) => {
  const [y, m] = yyyymm.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
};

export const weekLabel = (mondayISO) => {
  const end = addDays(mondayISO, 6);
  return `${formatDateShort(mondayISO)} – ${formatDateShort(end)}`;
};

export const dayName = (iso) => {
  const d = parseDate(iso);
  if (!d) return '';
  return d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
};

export const isToday = (iso) => iso === todayISO();

export const lastNDates = (n, endISO = todayISO()) => {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(endISO, -i));
  return out;
};
