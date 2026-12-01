import { Pause, Play, Check, X, Timer, Maximize2 } from 'lucide-react';
import { useElapsedMs, formatElapsed, pauseStopwatch, resumeStopwatch, resetStopwatch, buildCompletionLog } from '../utils/stopwatch';
import { todayISO } from '../utils/dates';

export default function StopwatchBar({ state, setState, onJumpToChapter, onOpenFullscreen }) {
  const { stopwatch, subjects } = state;
  const elapsedMs = useElapsedMs(stopwatch);

  if (!stopwatch?.active) return null;

  const subject = subjects.find((s) => s.id === stopwatch.subjectId);
  const chapter = subject?.chapters.find((c) => c.id === stopwatch.chapterId);

  const setStopwatch = (sw) => setState((prev) => ({ ...prev, stopwatch: sw }));

  const handlePause = () => setStopwatch(pauseStopwatch(stopwatch));
  const handleResume = () => setStopwatch(resumeStopwatch(stopwatch));
  const handleComplete = () => {
    const entry = buildCompletionLog(stopwatch);
    if (entry) {
      setState((prev) => ({
        ...prev,
        stopwatch: resetStopwatch(),
        studyLog: [
          ...prev.studyLog,
          { id: `log_${Date.now()}`, date: todayISO(), notes: '', source: 'stopwatch', ...entry },
        ],
      }));
    } else {
      setStopwatch(resetStopwatch());
    }
  };
  const handleDiscard = () => setStopwatch(resetStopwatch());

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 lg:left-64">
      <div className="bg-base-850 border-t border-base-700 shadow-[0_-8px_24px_-8px_rgba(0,0,0,0.5)]">
        <div className="max-w-[1400px] mx-auto px-2.5 sm:px-4 lg:px-8 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-3">
          <div className="hidden xs:flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg shrink-0" style={{ background: `${subject?.color || '#6d6bf6'}22` }}>
            <Timer size={14} style={{ color: subject?.color || '#6d6bf6' }} />
          </div>

          <div className="min-w-0 flex-1 cursor-pointer" onClick={onJumpToChapter} role="button">
            <div className="text-[11px] sm:text-xs font-medium text-ink-100 truncate flex items-center gap-1.5">
              {subject && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: subject.color }} />}
              {subject ? subject.shortName : 'Study session'}
              {chapter ? ` · ${chapter.name}` : ''}
            </div>
            <div className="hidden sm:block text-[11px] text-ink-500 hover:text-brand-400 truncate">
              {stopwatch.running ? 'Running — tap to open' : 'Paused — tap to open'}
            </div>
          </div>

          <span className="text-sm sm:text-base font-bold font-display tabular text-ink-100 shrink-0">{formatElapsed(elapsedMs)}</span>

          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button onClick={onOpenFullscreen} title="Full screen" className="inline-flex p-1.5 sm:p-2 rounded-lg text-ink-300 hover:text-ink-100 hover:bg-base-700">
              <Maximize2 size={13} className="sm:w-[15px] sm:h-[15px]" />
            </button>
            {stopwatch.running ? (
              <button onClick={handlePause} title="Pause" className="p-1.5 sm:p-2 rounded-lg bg-base-700 hover:bg-base-600 text-ink-100">
                <Pause size={13} className="sm:w-[15px] sm:h-[15px]" />
              </button>
            ) : (
              <button onClick={handleResume} title="Resume" className="p-1.5 sm:p-2 rounded-lg bg-base-700 hover:bg-base-600 text-ink-100">
                <Play size={13} className="sm:w-[15px] sm:h-[15px]" />
              </button>
            )}
            <button onClick={handleComplete} title="Complete & log hours" className="p-1.5 sm:p-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white">
              <Check size={13} className="sm:w-[15px] sm:h-[15px]" />
            </button>
            <button onClick={handleDiscard} title="Discard without saving" className="p-1.5 sm:p-2 rounded-lg text-ink-500 hover:text-rose-400 hover:bg-base-700">
              <X size={13} className="sm:w-[15px] sm:h-[15px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
