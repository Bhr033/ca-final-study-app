import { useEffect } from 'react';
import { ChevronDown, Maximize2, Pause, Play, X, Circle } from 'lucide-react';
import { useElapsedMs } from '../utils/stopwatch';
import { useWakeLock } from '../utils/wakeLock';
import { subjectProgress, totalChaptersDone } from '../utils/calculations';
import { todayISO } from '../utils/dates';

// The focus-timer page that opens when you start a timer: subject title,
// progress, time spent today / in total, a big ring with the running time,
// and the pause / mark-as-done / full-screen controls. Minimising it leaves
// the slim bar at the bottom of the app, so you can keep using the app.

const pad2 = (n) => String(n).padStart(2, '0');

function hm(hours) {
  const totalMin = Math.round(hours * 60);
  return `${Math.floor(totalMin / 60)}h ${pad2(totalMin % 60)}m`;
}

// A 270° gauge, open at the bottom. `fraction` (0..1) is how much is filled.
function Ring({ fraction, color, size = 280, action, children }) {
  const stroke = 22;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const sweep = 270;
  const start = 135; // degrees, measured clockwise from 3 o'clock
  const point = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };
  const arc = (from, to) => {
    const [x1, y1] = point(from);
    const [x2, y2] = point(to);
    const large = to - from > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };
  const filled = Math.max(0.004, Math.min(1, fraction)) * sweep;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size * 0.92 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0">
        <path d={arc(start, start + sweep)} stroke="#1b2230" strokeWidth={stroke} fill="none" strokeLinecap="round" />
        <path d={arc(start, start + filled)} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center" style={{ height: size }}>
        {children}
      </div>
      {action && <div className="absolute left-1/2 -translate-x-1/2 bottom-0">{action}</div>}
    </div>
  );
}

export default function TimerScreen({
  state, subject, chapter,
  onMinimize, onFullscreen, onPause, onResume, onComplete, onDiscard, onGoToChapter,
}) {
  const { stopwatch, studyLog, subjects } = state;
  const elapsedMs = useElapsedMs(stopwatch);
  useWakeLock(true);

  useEffect(() => {
    const onKey = (e) => {
      // Escape closes the full-screen clock first (if it is open), not this page.
      if (e.key === 'Escape' && !document.querySelector('[data-fullscreen-timer]')) onMinimize();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const color = subject?.color || '#F97316';
  const today = todayISO();
  const sessionHours = elapsedMs / 3600000;
  const subjectLogs = studyLog.filter((l) => l.subjectId === stopwatch.subjectId);
  const todayHours = subjectLogs.filter((l) => l.date === today).reduce((s, l) => s + (l.hours || 0), 0) + sessionHours;
  const totalHours = subjectLogs.reduce((s, l) => s + (l.hours || 0), 0) + sessionHours;
  const progress = subject ? subjectProgress(subject) : 0;
  const chapters = subject ? totalChaptersDone([subject]) : { done: 0, total: 0 };

  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const timeText = `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  const hourFraction = (totalSeconds % 3600) / 3600;

  return (
    <div className="fixed inset-0 z-50 bg-base-950 overflow-y-auto">
      <div className="max-w-md lg:max-w-5xl mx-auto px-4 lg:px-8 pt-4 lg:pt-8 pb-8 min-h-full flex flex-col">
        {/* Top row: minimise + title */}
        <div className="flex items-start gap-2">
          <button
            onClick={onMinimize}
            className="shrink-0 p-2 -ml-2 rounded-lg text-ink-300 hover:text-ink-100 hover:bg-base-800"
            title="Minimise (keeps timer running)"
          >
            <ChevronDown size={24} />
          </button>
          <div className="min-w-0 flex-1 pt-1">
            <h1 className="font-display font-bold text-lg leading-tight uppercase break-words" style={{ color }}>
              {subject ? `${subject.shortName}: ${subject.name}` : 'Study session'}
            </h1>
            {chapter && (
              <button onClick={onGoToChapter} className="text-xs text-ink-500 hover:text-brand-400 text-left mt-1 break-words">
                {chapter.name} · open chapter
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col flex-1 lg:flex-none lg:grid lg:grid-cols-2 lg:gap-8 lg:items-center lg:mt-6">
        <div className="flex flex-col">
        {/* Subject card */}
        <div className="mt-5 bg-base-850 border border-base-700 rounded-2xl p-4 lg:p-5">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2.5 rounded-full bg-base-700 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, progress)}%`, background: color }} />
            </div>
            <span className="text-sm font-semibold tabular" style={{ color }}>{Math.round(progress)}%</span>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[
              ['Spent Today', hm(todayHours)],
              ['Spent Total', hm(totalHours)],
              ['Chapters Done', `${chapters.done}/${chapters.total}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl p-2.5 min-w-0" style={{ background: `${color}14` }}>
                <div className="text-[11px] truncate" style={{ color }}>{label}</div>
                <div className="text-base lg:text-xl font-bold text-ink-100 mt-1 truncate tabular">{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 mt-3">
          <button
            onClick={onComplete}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 lg:py-4 rounded-2xl font-semibold text-sm"
            style={{ background: `${color}22`, color }}
          >
            <Circle size={18} /> Mark as Done
          </button>
          <button
            onClick={onFullscreen}
            className="px-5 rounded-2xl flex items-center justify-center"
            style={{ background: `${color}22`, color }}
            title="Full screen (landscape)"
          >
            <Maximize2 size={20} />
          </button>
        </div>

        </div>

        {/* Timer ring */}
        <div className="mt-3 lg:mt-5 bg-base-850 border border-base-700 rounded-2xl pt-6 pb-4 lg:py-8 px-3 flex-1 lg:flex-none flex flex-col items-center justify-center">
          <Ring
            fraction={hourFraction}
            color={color}
            size={typeof window === 'undefined' ? 280 : window.innerWidth >= 1024 ? 340 : Math.min(280, window.innerWidth - 64)}
            action={
              <button
                onClick={stopwatch.running ? onPause : onResume}
                className="w-[72px] h-[72px] rounded-full bg-white text-black flex items-center justify-center shadow-lg"
                title={stopwatch.running ? 'Pause' : 'Resume'}
              >
                {stopwatch.running ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
              </button>
            }
          >
            <div className="flex-1 flex flex-col items-center justify-center -mt-4">
              <p className="text-sm text-ink-300">{stopwatch.running ? 'focus mode' : 'paused'}</p>
              <p className="font-display font-bold text-ink-100 tabular text-[40px] leading-tight mt-1">{timeText}</p>
            </div>
          </Ring>
          <button
            onClick={onDiscard}
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-ink-500 hover:text-rose-400"
            title="Discard without saving"
          >
            <X size={14} /> Discard session
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
