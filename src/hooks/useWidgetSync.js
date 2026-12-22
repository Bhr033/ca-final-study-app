import { useEffect } from 'react';
import { pushWidgetData } from '../utils/widgetSync';

// Keeps the home-screen widgets up to date whenever the study data changes.
export function useWidgetSync(state) {
  const { subjects, settings, studyLog, dailyTasks } = state;
  useEffect(() => {
    const t = setTimeout(() => pushWidgetData({ subjects, settings, studyLog, dailyTasks }), 1500);
    return () => clearTimeout(t);
  }, [subjects, settings, studyLog, dailyTasks]);
}
