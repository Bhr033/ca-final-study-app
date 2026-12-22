import { useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import CommandCenter from './components/CommandCenter';
import SubjectTracker from './components/SubjectTracker';
import HomeworkTracker from './components/HomeworkTracker';
import TestAnalytics from './components/TestAnalytics';
import DailyPlanner from './components/DailyPlanner';
import WeeklyReview from './components/WeeklyReview';
import MonthlyDashboard from './components/MonthlyDashboard';
import DataManager from './components/DataManager';
import StopwatchBar from './components/StopwatchBar';
import FullscreenTimer from './components/FullscreenTimer';
import TimerScreen from './components/TimerScreen';
import { localStart } from './utils/stopwatch';
import { usePersistentState } from './utils/storage';
import { studyStreak } from './utils/calculations';
import { pauseStopwatch, resumeStopwatch, resetStopwatch, buildCompletionLog } from './utils/stopwatch';
import { todayISO } from './utils/dates';
import { useAuth } from './hooks/useAuth';
import { useCloudSync } from './hooks/useCloudSync';
import { useTimerNotification } from './hooks/useTimerNotification';
import { useAppUpdate } from './hooks/useAppUpdate';
import { useWidgetSync } from './hooks/useWidgetSync';
import LoginScreen, { LoadingScreen } from './components/LoginScreen';

const VALID_PAGES = ['dashboard', 'subjects', 'homework', 'tests', 'daily', 'weekly', 'monthly', 'data'];
const LAST_PAGE_KEY = 'ca-final-os-last-page';

// Plain, local-only UI state (which page you were on) — deliberately kept
// separate from the synced app data, so it's per-device and never fights
// with cloud sync.
function getInitialPage() {
  try {
    const saved = window.localStorage.getItem(LAST_PAGE_KEY);
    return VALID_PAGES.includes(saved) ? saved : 'dashboard';
  } catch {
    return 'dashboard';
  }
}

export default function App() {
  const [state, setState, savedAt] = usePersistentState();
  const [page, setPageRaw] = useState(getInitialPage);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [subjectTrackerActiveId, setSubjectTrackerActiveId] = useState(null);
  const [fullscreenTimerOpen, setFullscreenTimerOpen] = useState(false);
  const [timerScreenOpen, setTimerScreenOpen] = useState(false);
  const overlayRef = useRef({ fullscreen: false, screen: false });

  const { user, authLoading, signUp, signIn, resetPassword, signOutUser, configured } = useAuth();
  const appUpdate = useAppUpdate();
  const syncStatus = useCloudSync(user, state, setState);
  const cloudSync = { configured, user, authLoading, status: syncStatus, signIn, signUp, signOutUser };

  const streak = studyStreak(state.studyLog);
  const timerActive = !!state.stopwatch?.active;

  useTimerNotification(state.stopwatch, state.subjects);
  useWidgetSync(state);

  overlayRef.current = { fullscreen: fullscreenTimerOpen, screen: timerScreenOpen };

  // Open the timer screen when a timer is started on this device; close it
  // when the timer ends.
  const wasActiveRef = useRef(timerActive);
  useEffect(() => {
    if (timerActive && !wasActiveRef.current && Date.now() - localStart.at < 3000) {
      setTimerScreenOpen(true);
    }
    if (!timerActive) {
      setTimerScreenOpen(false);
      setFullscreenTimerOpen(false);
    }
    wasActiveRef.current = timerActive;
  }, [timerActive]);

  // Remember the current page across refreshes/reopens (e.g. reopening the
  // installed mobile app) — remounting on "dashboard" every time was jarring
  // if you'd been deep in the Daily Planner.
  const setPage = (next) => {
    setPageRaw(next);
    try {
      window.localStorage.setItem(LAST_PAGE_KEY, next);
    } catch {
      // Private browsing / storage disabled — page just won't persist, no big deal.
    }
  };

  // Android/mobile-browser back button: rather than exiting the app the
  // instant back is pressed from wherever you happen to be, the first back
  // press takes you to Command Center (like a "home" stop), and only a
  // second back press (from Command Center) actually exits/closes the tab
  // — the same pattern real Android apps use.
  useEffect(() => {
    window.history.pushState({ appTrap: true }, '');
    const onPopState = () => {
      // Back button closes the full-screen clock, then the timer screen, first.
      if (overlayRef.current.fullscreen || overlayRef.current.screen) {
        if (overlayRef.current.fullscreen) setFullscreenTimerOpen(false);
        else setTimerScreenOpen(false);
        window.history.pushState({ appTrap: true }, '');
        return;
      }
      setPageRaw((prevPage) => {
        if (prevPage !== 'dashboard') {
          try {
            window.localStorage.setItem(LAST_PAGE_KEY, 'dashboard');
          } catch {
            // ignore
          }
          window.history.pushState({ appTrap: true }, '');
          return 'dashboard';
        }
        // Already home — let this back press proceed normally (closes the
        // app/tab or returns to whatever was open before it), don't re-trap.
        return prevPage;
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // The floating bar's "tap to view" link: jump to the exact chapter if the
  // session is chapter-specific, otherwise back to the Daily Planner — the
  // stopwatch's home base now that it doesn't have its own page.
  const jumpToTimerContext = () => {
    if (state.stopwatch?.chapterId && state.stopwatch?.subjectId) {
      setSubjectTrackerActiveId(state.stopwatch.subjectId);
      setPage('subjects');
    } else {
      setPage('daily');
    }
  };

  // Shared stopwatch actions so the full-screen overlay behaves identically
  // to every other pause/resume/complete control in the app.
  const setStopwatch = (sw) => setState((prev) => ({ ...prev, stopwatch: sw }));
  const handlePause = () => setStopwatch(pauseStopwatch(state.stopwatch));
  const handleResume = () => setStopwatch(resumeStopwatch(state.stopwatch));
  const handleComplete = () => {
    const entry = buildCompletionLog(state.stopwatch);
    setFullscreenTimerOpen(false);
    if (entry) {
      setState((prev) => ({
        ...prev,
        stopwatch: resetStopwatch(),
        studyLog: [...prev.studyLog, { id: `log_${Date.now()}`, date: todayISO(), notes: '', source: 'stopwatch', ...entry }],
      }));
    } else {
      setStopwatch(resetStopwatch());
    }
  };

  const fullscreenSubject = state.subjects.find((s) => s.id === state.stopwatch?.subjectId);
  const fullscreenChapter = fullscreenSubject?.chapters.find((c) => c.id === state.stopwatch?.chapterId);

  const pages = {
    dashboard: <CommandCenter state={state} setState={setState} setPage={setPage} />,
    subjects: (
      <SubjectTracker
        state={state}
        setState={setState}
        activeId={subjectTrackerActiveId ?? state.subjects[0]?.id}
        setActiveId={setSubjectTrackerActiveId}
        onOpenFullscreen={() => setFullscreenTimerOpen(true)}
      />
    ),
    homework: <HomeworkTracker state={state} setState={setState} />,
    tests: <TestAnalytics state={state} setState={setState} />,
    daily: <DailyPlanner state={state} setState={setState} onOpenFullscreen={() => setFullscreenTimerOpen(true)} />,
    weekly: <WeeklyReview state={state} setState={setState} />,
    monthly: <MonthlyDashboard state={state} setState={setState} />,
    data: <DataManager state={state} setState={setState} cloudSync={cloudSync} appUpdate={appUpdate} />,
  };

  // Sign-in comes first: nothing else is shown until you are signed in.
  if (configured && authLoading) return <LoadingScreen />;
  if (configured && !user) return <LoginScreen signIn={signIn} signUp={signUp} resetPassword={resetPassword} />;

  return (
    <div className="min-h-screen bg-base-950 text-ink-100 flex">
      <Sidebar
        page={page}
        setPage={setPage}
        subjects={state.subjects}
        settings={state.settings}
        streak={streak}
        mobileOpen={mobileNavOpen}
        setMobileOpen={setMobileNavOpen}
        timerActive={timerActive}
      />
      <div className="flex-1 min-w-0">
        <TopBar page={page} settings={state.settings} savedAt={savedAt} onMenuClick={() => setMobileNavOpen(true)} syncStatus={syncStatus} appUpdate={appUpdate} />
        <main className={`p-4 lg:p-8 max-w-[1400px] mx-auto ${timerActive ? 'pb-24' : ''}`}>
          {pages[page]}
        </main>
      </div>
      <StopwatchBar
        state={state}
        setState={setState}
        onJumpToChapter={() => setTimerScreenOpen(true)}
        onOpenFullscreen={() => setFullscreenTimerOpen(true)}
      />
      {timerScreenOpen && timerActive && (
        <TimerScreen
          state={state}
          subject={fullscreenSubject}
          chapter={fullscreenChapter}
          onMinimize={() => setTimerScreenOpen(false)}
          onFullscreen={() => setFullscreenTimerOpen(true)}
          onPause={handlePause}
          onResume={handleResume}
          onComplete={handleComplete}
          onDiscard={() => setStopwatch(resetStopwatch())}
          onGoToChapter={() => { setTimerScreenOpen(false); jumpToTimerContext(); }}
        />
      )}
      {fullscreenTimerOpen && timerActive && (
        <FullscreenTimer
          stopwatch={state.stopwatch}
          subject={fullscreenSubject}
          chapter={fullscreenChapter}
          onClose={() => setFullscreenTimerOpen(false)}
          onPause={handlePause}
          onResume={handleResume}
          onComplete={handleComplete}
        />
      )}
    </div>
  );
}
