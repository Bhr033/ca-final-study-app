import { todayISO, daysBetween, addDays, startOfWeek } from './dates';

// Weights for one chapter's overall readiness. Kept in one place so the
// dashboard, subject tracker, and burndown chart all agree on the same math.
export const WEIGHTS = {
  lectures: 0.30,
  sm: 0.15,
  facultyNotes: 0.10,
  qb: 0.15,
  r1: 0.075,
  r2: 0.075,
  r3: 0.05,
  t1: 0.05,
  t2: 0.05,
};

export const clamp01 = (n) => Math.max(0, Math.min(1, n));

export function lecturePct(chapter) {
  if (!chapter.totalLectures) return 0;
  return clamp01(chapter.lecturesWatched / chapter.totalLectures);
}

export function isLectureComplete(chapter) {
  return chapter.totalLectures > 0 && chapter.lecturesWatched >= chapter.totalLectures;
}

export function chapterProgress(chapter) {
  const lp = lecturePct(chapter);
  let score = lp * WEIGHTS.lectures;
  score += (chapter.sm ? 1 : 0) * WEIGHTS.sm;
  score += (chapter.facultyNotes ? 1 : 0) * WEIGHTS.facultyNotes;
  score += (chapter.qb ? 1 : 0) * WEIGHTS.qb;
  score += (chapter.r1 ? 1 : 0) * WEIGHTS.r1;
  score += (chapter.r2 ? 1 : 0) * WEIGHTS.r2;
  score += (chapter.r3 ? 1 : 0) * WEIGHTS.r3;
  score += (chapter.t1?.done ? 1 : 0) * WEIGHTS.t1;
  score += (chapter.t2?.done ? 1 : 0) * WEIGHTS.t2;
  return clamp01(score) * 100;
}

export function subjectProgress(subject) {
  if (!subject.chapters.length) return 0;
  const totalWeight = subject.chapters.reduce((s, c) => s + (c.totalLectures || 1), 0) || 1;
  const weighted = subject.chapters.reduce(
    (s, c) => s + chapterProgress(c) * (c.totalLectures || 1),
    0
  );
  return weighted / totalWeight;
}

export function overallReadiness(subjects) {
  if (!subjects.length) return 0;
  const totalWeight = subjects.reduce(
    (s, subj) => s + subj.chapters.reduce((cs, c) => cs + (c.totalLectures || 1), 0),
    0
  ) || 1;
  const weighted = subjects.reduce((s, subj) => s + subjectProgress(subj) * (subj.chapters.reduce((cs, c) => cs + (c.totalLectures || 1), 0) || 1), 0);
  return weighted / totalWeight;
}

export function subjectLectureStats(subject) {
  const watched = subject.chapters.reduce((s, c) => s + Math.min(c.lecturesWatched, c.totalLectures), 0);
  const total = subject.chapters.reduce((s, c) => s + c.totalLectures, 0);
  return { watched, total, pct: total ? (watched / total) * 100 : 0 };
}

export function totalChaptersDone(subjects) {
  let done = 0;
  let total = 0;
  subjects.forEach((s) => {
    s.chapters.forEach((c) => {
      total += 1;
      if (chapterProgress(c) >= 99.5) done += 1;
    });
  });
  return { done, total };
}

export function totalLecturesAcross(subjects) {
  let watched = 0;
  let total = 0;
  subjects.forEach((s) => {
    s.chapters.forEach((c) => {
      watched += Math.min(c.lecturesWatched, c.totalLectures);
      total += c.totalLectures;
    });
  });
  return { watched, total };
}

export function totalChapterCount(subjects) {
  return subjects.reduce((s, subj) => s + subj.chapters.length, 0);
}

export function lectureCompleteChapterCount(subjects) {
  let n = 0;
  subjects.forEach((s) => s.chapters.forEach((c) => { if (isLectureComplete(c)) n += 1; }));
  return n;
}

// Computes (and appends if missing) today's burndown snapshot, then returns
// the full series including a projected "ideal" line to the lectures deadline.
export function buildBurndownSeries(subjects, settings, history) {
  const totalChapters = totalChapterCount(subjects);
  const completeToday = lectureCompleteChapterCount(subjects);
  const remainingToday = totalChapters - completeToday;
  const today = todayISO();

  const cleanHistory = (history || []).filter((h) => h.date !== today);
  const fullHistory = [...cleanHistory, { date: today, remaining: remainingToday }].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const startDate = fullHistory[0]?.date || today;
  const deadline = settings.lecturesDeadline;
  const totalSpan = Math.max(1, daysBetween(startDate, deadline) || 1);
  const startRemaining = fullHistory[0]?.remaining ?? totalChapters;

  const series = [];
  const span = Math.max(totalSpan, daysBetween(startDate, today) || 0);
  for (let i = 0; i <= span; i++) {
    const date = addDays(startDate, i);
    const idealRemaining = Math.max(0, startRemaining - (startRemaining / totalSpan) * i);
    const actualPoint = fullHistory.find((h) => h.date === date);
    series.push({
      date,
      ideal: Math.round(idealRemaining * 10) / 10,
      actual: actualPoint ? actualPoint.remaining : null,
    });
  }

  return { series, fullHistory, remainingToday, totalChapters };
}

export function studyStreak(studyLog) {
  if (!studyLog.length) return 0;
  const datesWithHours = new Set(studyLog.filter((l) => l.hours > 0).map((l) => l.date));
  let streak = 0;
  let cursor = todayISO();
  // allow streak to still "count" if today has no entry yet but yesterday does
  if (!datesWithHours.has(cursor)) {
    cursor = addDays(cursor, -1);
  }
  while (datesWithHours.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function weeklyHoursSeries(studyLog, weeks = 8) {
  const out = [];
  const thisMonday = startOfWeek(todayISO());
  for (let w = weeks - 1; w >= 0; w--) {
    const start = addDays(thisMonday, -w * 7);
    const end = addDays(start, 6);
    const hours = studyLog
      .filter((l) => l.date >= start && l.date <= end)
      .reduce((s, l) => s + Number(l.hours || 0), 0);
    out.push({ week: start, hours: Math.round(hours * 10) / 10 });
  }
  return out;
}

export function dailyHoursSeries(studyLog, days = 14) {
  const today = todayISO();
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const hours = studyLog.filter((l) => l.date === date).reduce((s, l) => s + Number(l.hours || 0), 0);
    out.push({ date, hours: Math.round(hours * 10) / 10 });
  }
  return out;
}

export function totalHoursLogged(studyLog) {
  return studyLog.reduce((s, l) => s + Number(l.hours || 0), 0);
}

// --- Homework sums tracking (independent of the readiness % above) ---

export function chapterHomeworkPct(chapter) {
  const total = chapter.hwTotal || 0;
  if (!total) return 0;
  return clamp01((chapter.hwDone || 0) / total) * 100;
}

export function subjectHomeworkStats(subject) {
  const done = subject.chapters.reduce((s, c) => s + Math.min(c.hwDone || 0, c.hwTotal || 0), 0);
  const total = subject.chapters.reduce((s, c) => s + (c.hwTotal || 0), 0);
  return { done, total, pending: total - done, pct: total ? (done / total) * 100 : 0 };
}

export function overallHomeworkStats(subjects) {
  let done = 0;
  let total = 0;
  subjects.forEach((s) => {
    const stats = subjectHomeworkStats(s);
    done += stats.done;
    total += stats.total;
  });
  return { done, total, pending: total - done, pct: total ? (done / total) * 100 : 0 };
}
