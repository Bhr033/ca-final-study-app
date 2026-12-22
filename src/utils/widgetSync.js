import { registerPlugin } from '@capacitor/core';
import { isNative } from './native';
import {
  overallReadiness, totalChaptersDone, totalHoursLogged, studyStreak,
} from './calculations';
import { todayISO } from './dates';

// Sends the numbers shown on the phone's home-screen widgets to the Android
// side. Does nothing in a browser, or in an older APK without widgets.
const WidgetBridge = registerPlugin('WidgetBridge');

export function buildWidgetSummary(state) {
  const { subjects = [], settings = {}, studyLog = [], dailyTasks = [] } = state;
  const today = todayISO();
  const { done, total } = totalChaptersDone(subjects);
  const todaysTasks = dailyTasks.filter((t) => t.date === today);
  const todayHours = studyLog
    .filter((e) => e.date === today)
    .reduce((sum, e) => sum + (Number(e.hours) || 0), 0);
  return {
    examDate: settings.examStartDate || '',
    lectureDate: settings.lecturesDeadline || '',
    todayDate: today,
    streak: studyStreak(studyLog),
    readiness: Math.round(overallReadiness(subjects)),
    chaptersDone: done,
    chaptersTotal: total,
    hoursTotal: Math.round(totalHoursLogged(studyLog) * 10) / 10,
    todayHours: Math.round(todayHours * 10) / 10,
    tasksDone: todaysTasks.filter((t) => t.completed).length,
    tasksTotal: todaysTasks.length,
  };
}

export async function pushWidgetData(state) {
  if (!isNative) return;
  try {
    await WidgetBridge.update({ json: JSON.stringify(buildWidgetSummary(state)) });
  } catch {
    // Old APK without widgets, or no widget placed: nothing to do.
  }
}
