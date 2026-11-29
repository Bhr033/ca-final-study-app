import { useMemo, useState } from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, Clock, CalendarDays, Play, Pause, Check, X, Timer, Maximize2 } from 'lucide-react';
import Card from './shared/Card';
import ProgressBar from './shared/ProgressBar';
import { Button, Input, Select, Label } from './shared/FormControls';
import Modal from './shared/Modal';
import ConfirmDialog from './shared/ConfirmDialog';
import QuickLogModal from './QuickLogModal';
import StartTimerModal from './StartTimerModal';
import { HourHeatmapRow, HourHeatmapLabels } from './shared/HourHeatmap';
import { todayISO, addDays, formatDateLong, dayName } from '../utils/dates';
import {
  startStopwatch, pauseStopwatch, resumeStopwatch, resetStopwatch, buildCompletionLog,
  useElapsedMs, formatElapsed,
} from '../utils/stopwatch';

const STRIP_PAST = 4;
const STRIP_FUTURE = 4;

export default function DailyPlanner({ state, setState, onOpenFullscreen }) {
  const { subjects, dailyTasks, studyLog, stopwatch } = state;
  const [date, setDate] = useState(todayISO());
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [startTimerOpen, setStartTimerOpen] = useState(false);
  const [deleteTaskId, setDeleteTaskId] = useState(null);
  const [deleteLogId, setDeleteLogId] = useState(null);

  const tasksForDay = useMemo(
    () => dailyTasks.filter((t) => t.date === date).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [dailyTasks, date]
  );
  const logsForDay = useMemo(() => studyLog.filter((l) => l.date === date), [studyLog, date]);
  const totalHours = logsForDay.reduce((s, l) => s + Number(l.hours || 0), 0);

  const completedCount = tasksForDay.filter((t) => t.completed).length;
  const scheduleProgressPct = tasksForDay.length ? (completedCount / tasksForDay.length) * 100 : 0;

  const hourBucketsForDay = useMemo(() => {
    const agg = {};
    logsForDay
      .filter((l) => l.source === 'stopwatch' && l.hourBuckets)
      .forEach((l) => {
        Object.entries(l.hourBuckets).forEach(([h, m]) => { agg[h] = (agg[h] || 0) + m; });
      });
    return agg;
  }, [logsForDay]);
  const hasHourData = Object.values(hourBucketsForDay).some((m) => m > 0);

  const stripDates = useMemo(
    () => Array.from({ length: STRIP_PAST + STRIP_FUTURE + 1 }, (_, i) => addDays(date, i - STRIP_PAST)),
    [date]
  );
  const hoursByDate = useMemo(() => {
    const map = {};
    studyLog.forEach((l) => { map[l.date] = (map[l.date] || 0) + Number(l.hours || 0); });
    return map;
  }, [studyLog]);
  const taskCountByDate = useMemo(() => {
    const map = {};
    dailyTasks.forEach((t) => { map[t.date] = (map[t.date] || 0) + 1; });
    return map;
  }, [dailyTasks]);

  const addTask = (task) => {
    setState((prev) => ({ ...prev, dailyTasks: [...prev.dailyTasks, { id: `task_${Date.now()}`, date, completed: false, ...task }] }));
  };
  const toggleTask = (id) => {
    setState((prev) => ({ ...prev, dailyTasks: prev.dailyTasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)) }));
  };
  const deleteTask = (id) => {
    setState((prev) => ({ ...prev, dailyTasks: prev.dailyTasks.filter((t) => t.id !== id) }));
    setDeleteTaskId(null);
  };
  const addLog = (entry) => {
    setState((prev) => ({ ...prev, studyLog: [...prev.studyLog, { id: `log_${Date.now()}`, ...entry }] }));
  };
  const deleteLog = (id) => {
    setState((prev) => ({ ...prev, studyLog: prev.studyLog.filter((l) => l.id !== id) }));
    setDeleteLogId(null);
  };

  // --- Stopwatch, embedded right here instead of a separate page ---
  const setStopwatch = (sw) => setState((prev) => ({ ...prev, stopwatch: sw }));
  const handleStart = (subjectId, chapterId) => setStopwatch(startStopwatch(subjectId, chapterId));
  const handlePause = () => setStopwatch(pauseStopwatch(stopwatch));
  const handleResume = () => setStopwatch(resumeStopwatch(stopwatch));
  const handleComplete = () => {
    const entry = buildCompletionLog(stopwatch);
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
  const handleDiscard = () => setStopwatch(resetStopwatch());

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-center justify-between gap-3">
          <button onClick={() => setDate((d) => addDays(d, -1))} className="text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700 shrink-0">
            <ChevronLeft size={18} />
          </button>
          <div className="text-center min-w-0">
            <div className="font-display font-bold text-ink-100">{formatDateLong(date)}</div>
            <button onClick={() => setDate(todayISO())} className="text-xs text-brand-400 hover:text-brand-500">Jump to today</button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label className="relative text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700 cursor-pointer flex items-center">
              <CalendarDays size={18} />
              <input
                type="date"
                value={date}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </label>
            <button onClick={() => setDate((d) => addDays(d, 1))} className="text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Quick day strip — browse recent past days and plan ahead at a glance */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none mt-4 pt-3 border-t border-base-700">
          {stripDates.map((d) => {
            const isSelected = d === date;
            const isToday = d === todayISO();
            const hrs = hoursByDate[d];
            const taskCount = taskCountByDate[d];
            return (
              <button
                key={d}
                onClick={() => setDate(d)}
                className={`shrink-0 flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-lg border text-center min-w-[52px] transition-colors
                  ${isSelected ? 'bg-brand-500 border-brand-500 text-white' : 'border-base-700 text-ink-300 hover:border-base-600 hover:bg-base-800'}`}
              >
                <span className="text-[10px] uppercase opacity-70">{dayName(d)}</span>
                <span className={`text-sm font-semibold tabular ${isToday && !isSelected ? 'text-brand-400' : ''}`}>{Number(d.slice(-2))}</span>
                <span className="text-[9px] tabular opacity-80">
                  {hrs ? `${hrs.toFixed(1)}h` : taskCount ? `${taskCount} pl.` : '·'}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Schedule progress report */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatBlock label="Planned sessions" value={tasksForDay.length} />
        <StatBlock label="Completed" value={completedCount} />
        <StatBlock label="Completion" value={`${scheduleProgressPct.toFixed(0)}%`} accent={tasksForDay.length > 0 && completedCount === tasksForDay.length} />
      </div>

      {/* Study Timer — inline, no separate page */}
      <Card title="Study Timer" subtitle={stopwatch.active ? undefined : 'Start a focused session for any subject or chapter'}>
        {stopwatch.active ? (
          <ActiveTimerInline
            stopwatch={stopwatch}
            subjects={subjects}
            onPause={handlePause}
            onResume={handleResume}
            onComplete={handleComplete}
            onDiscard={handleDiscard}
            onOpenFullscreen={onOpenFullscreen}
          />
        ) : (
          <Button onClick={() => setStartTimerOpen(true)}><Play size={15} /> Start Timer</Button>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card
          title="Schedule"
          subtitle={`${dayName(date)} · ${tasksForDay.length} session${tasksForDay.length === 1 ? '' : 's'} planned`}
          action={<Button onClick={() => setAddTaskOpen(true)} className="py-1.5"><Plus size={14} /> Add session</Button>}
        >
          {tasksForDay.length === 0 ? (
            <p className="text-sm text-ink-500 py-6 text-center">Nothing planned yet. Add your first session for the day.</p>
          ) : (
            <>
              <ProgressBar value={scheduleProgressPct} color="#6d6bf6" height={5} />
              <div className="space-y-2 mt-3">
                {tasksForDay.map((t) => {
                  const subj = subjects.find((s) => s.id === t.subjectId);
                  const chap = subj?.chapters.find((c) => c.id === t.chapterId);
                  return (
                    <div key={t.id} className="flex items-center gap-3 bg-base-800/60 border border-base-700 rounded-xl px-3.5 py-3">
                      <input type="checkbox" className="pill" checked={t.completed} onChange={() => toggleTask(t.id)} />
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium truncate ${t.completed ? 'text-ink-500 line-through' : 'text-ink-100'}`}>{t.title}</div>
                        <div className="text-[11px] text-ink-500 flex items-center gap-2 flex-wrap mt-0.5">
                          <span className="flex items-center gap-1"><Clock size={11} /> {t.startTime}–{t.endTime}</span>
                          {subj && (
                            <span className="flex items-center gap-1" style={{ color: subj.color }}>
                              <span className="w-1.5 h-1.5 rounded-full" style={{ background: subj.color }} />
                              {subj.shortName}{chap ? ` · ${chap.name}` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                      <button onClick={() => setDeleteTaskId(t.id)} className="text-ink-500 hover:text-rose-400 p-1 shrink-0"><Trash2 size={14} /></button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>

        <Card
          title="Study Log"
          subtitle={`${totalHours.toFixed(1)}h logged this day`}
          action={<Button onClick={() => setLogOpen(true)} className="py-1.5"><Plus size={14} /> Log hours</Button>}
        >
          {logsForDay.length === 0 ? (
            <p className="text-sm text-ink-500 py-6 text-center">No hours logged for this day yet.</p>
          ) : (
            <div className="space-y-2">
              {logsForDay.map((l) => {
                const subj = subjects.find((s) => s.id === l.subjectId);
                const chap = subj?.chapters.find((c) => c.id === l.chapterId);
                return (
                  <div key={l.id} className="flex items-center gap-3 bg-base-800/60 border border-base-700 rounded-xl px-3.5 py-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-ink-100 flex items-center gap-2 flex-wrap">
                        <span className="tabular">{l.hours}h</span>
                        {subj && (
                          <span className="flex items-center gap-1 text-xs" style={{ color: subj.color }}>
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: subj.color }} />
                            {subj.shortName}{chap ? ` · ${chap.name}` : ''}
                          </span>
                        )}
                        {l.source === 'stopwatch' && (
                          <span className="text-[10px] bg-base-700 text-ink-500 rounded px-1.5 py-0.5 flex items-center gap-1">
                            <Timer size={9} /> timer
                          </span>
                        )}
                      </div>
                      {l.notes && <div className="text-[11px] text-ink-500 truncate mt-0.5">{l.notes}</div>}
                    </div>
                    <button onClick={() => setDeleteLogId(l.id)} className="text-ink-500 hover:text-rose-400 p-1 shrink-0"><Trash2 size={14} /></button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card title="Hourly Heatmap" subtitle="When this day's timer-logged hours happened">
        {!hasHourData ? (
          <p className="text-sm text-ink-500 py-4 text-center">
            No timer sessions logged for this day yet. Use the Study Timer above and the hours show up here by time of day.
          </p>
        ) : (
          <>
            <HourHeatmapRow minutesByHour={hourBucketsForDay} />
            <HourHeatmapLabels />
          </>
        )}
      </Card>

      <AddTaskModal open={addTaskOpen} onClose={() => setAddTaskOpen(false)} subjects={subjects} onSave={addTask} />
      <QuickLogModal open={logOpen} onClose={() => setLogOpen(false)} subjects={subjects} onSave={addLog} />
      <StartTimerModal open={startTimerOpen} onClose={() => setStartTimerOpen(false)} subjects={subjects} onStart={handleStart} />
      <ConfirmDialog open={!!deleteTaskId} title="Remove this session?" message="This can't be undone." onConfirm={() => deleteTask(deleteTaskId)} onCancel={() => setDeleteTaskId(null)} />
      <ConfirmDialog open={!!deleteLogId} title="Delete this log entry?" message="This can't be undone." onConfirm={() => deleteLog(deleteLogId)} onCancel={() => setDeleteLogId(null)} />
    </div>
  );
}

function ActiveTimerInline({ stopwatch, subjects, onPause, onResume, onComplete, onDiscard, onOpenFullscreen }) {
  const elapsedMs = useElapsedMs(stopwatch);
  const subject = subjects.find((s) => s.id === stopwatch.subjectId);
  const chapter = subject?.chapters.find((c) => c.id === stopwatch.chapterId);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${subject?.color || '#6d6bf6'}1f` }}
        >
          <Timer size={18} style={{ color: subject?.color || '#6d6bf6' }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm text-ink-100 font-medium flex items-center gap-1.5 truncate">
            {subject && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: subject.color }} />}
            <span className="truncate">{subject ? `${subject.shortName} — ${subject.name}` : 'Study session'}</span>
          </div>
          {chapter && <div className="text-xs text-ink-500 truncate">{chapter.name}</div>}
        </div>
        <button
          onClick={onOpenFullscreen}
          title="Full screen"
          className="shrink-0 text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700"
        >
          <Maximize2 size={16} />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="text-3xl sm:text-2xl font-bold font-display tabular text-ink-100">{formatElapsed(elapsedMs)}</div>
        <div className="flex items-center gap-2 flex-wrap">
          {stopwatch.running ? (
            <Button variant="ghost" onClick={onPause}><Pause size={15} /> Pause</Button>
          ) : (
            <Button variant="ghost" onClick={onResume}><Play size={15} /> Resume</Button>
          )}
          <Button onClick={onComplete}><Check size={15} /> Complete</Button>
          <Button variant="subtle" onClick={onDiscard}><X size={15} /></Button>
        </div>
      </div>
    </div>
  );
}

function StatBlock({ label, value, accent }) {
  return (
    <div className="bg-base-850 border border-base-700 rounded-2xl p-4">
      <div className="text-[11px] uppercase tracking-wide text-ink-500 mb-1">{label}</div>
      <div className={`text-2xl font-bold font-display tabular ${accent ? 'text-emerald-400' : 'text-ink-100'}`}>{value}</div>
    </div>
  );
}

function AddTaskModal({ open, onClose, subjects, onSave }) {
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [chapterId, setChapterId] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');

  const subject = subjects.find((s) => s.id === subjectId);

  const reset = () => { setTitle(''); setSubjectId(subjects[0]?.id || ''); setChapterId(''); setStartTime('09:00'); setEndTime('11:00'); };

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({ title: title.trim(), subjectId, chapterId: chapterId || null, startTime, endTime });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title="Add a planned session"
      footer={<><Button variant="ghost" onClick={() => { reset(); onClose(); }}>Cancel</Button><Button onClick={handleSave}>Add session</Button></>}
    >
      <div className="space-y-3">
        <div><Label>Title</Label><Input className="w-full" placeholder="e.g. Ind AS 115 — first watch" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Start time</Label><Input className="w-full" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></div>
          <div><Label>End time</Label><Input className="w-full" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></div>
        </div>
        <div>
          <Label>Subject</Label>
          <Select className="w-full" value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setChapterId(''); }}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.shortName} — {s.name}</option>)}
          </Select>
        </div>
        {subject && subject.chapters.length > 0 && (
          <div>
            <Label>Chapter (optional)</Label>
            <Select className="w-full" value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
              <option value="">— Not chapter-specific —</option>
              {subject.chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
        )}
      </div>
    </Modal>
  );
}
