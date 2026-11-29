import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  LineChart, Line, Legend, Cell,
} from 'recharts';
import { Flame, Clock, BookCheck, Target, Plus, ArrowRight, CalendarClock, Timer as TimerIcon } from 'lucide-react';
import Card from './shared/Card';
import ProgressBar from './shared/ProgressBar';
import ProgressRing from './shared/ProgressRing';
import { Button } from './shared/FormControls';
import QuickLogModal from './QuickLogModal';
import StartTimerModal from './StartTimerModal';
import { startStopwatch } from '../utils/stopwatch';
import {
  overallReadiness, subjectProgress, subjectLectureStats, totalChaptersDone,
  totalHoursLogged, studyStreak, weeklyHoursSeries, buildBurndownSeries,
  subjectHomeworkStats, overallHomeworkStats,
} from '../utils/calculations';
import { daysUntil, formatDateLong, todayISO } from '../utils/dates';

const AXIS_COLOR = '#717b93';
const GRID_COLOR = '#1b2230';

const tooltipStyle = {
  background: '#10141d',
  border: '1px solid #262f41',
  borderRadius: 10,
  fontSize: 12,
  color: '#eef1f7',
};

export default function CommandCenter({ state, setState, setPage }) {
  const { subjects, settings, studyLog, dailyTasks, burndownHistory, stopwatch } = state;
  const [logOpen, setLogOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);

  const readiness = overallReadiness(subjects);
  const { done: chaptersDone, total: chaptersTotal } = totalChaptersDone(subjects);
  const hoursLogged = totalHoursLogged(studyLog);
  const streak = studyStreak(studyLog);
  const daysToExam = daysUntil(settings.examStartDate);
  const daysToLectures = daysUntil(settings.lecturesDeadline);
  const homework = useMemo(() => overallHomeworkStats(subjects), [subjects]);

  const weeklyData = useMemo(() => weeklyHoursSeries(studyLog, 8), [studyLog]);
  const radarData = useMemo(
    () => subjects.map((s) => ({ subject: s.shortName, score: Math.round(subjectProgress(s)) })),
    [subjects]
  );
  const barData = useMemo(
    () => subjects.map((s) => ({ name: s.shortName, value: Math.round(subjectProgress(s)), color: s.color })),
    [subjects]
  );

  const burndown = useMemo(
    () => buildBurndownSeries(subjects, settings, burndownHistory),
    [subjects, settings, burndownHistory]
  );

  // persist today's burndown snapshot once per day
  useEffect(() => {
    const today = todayISO();
    const already = (burndownHistory || []).some((h) => h.date === today);
    if (!already) {
      setState((prev) => ({
        ...prev,
        burndownHistory: [
          ...(prev.burndownHistory || []).filter((h) => h.date !== today),
          { date: today, remaining: burndown.remainingToday },
        ],
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const today = todayISO();
  const todaysTasks = dailyTasks.filter((t) => t.date === today);

  const handleLog = (entry) => {
    setState((prev) => ({ ...prev, studyLog: [...prev.studyLog, { id: `log_${Date.now()}`, ...entry }] }));
  };

  const handleStartTimer = (subjectId, chapterId) => {
    setState((prev) => ({ ...prev, stopwatch: startStopwatch(subjectId, chapterId) }));
  };

  return (
    <div className="space-y-5">
      {/* Stat strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Days to Exam" value={daysToExam ?? '—'} sub={formatDateLong(settings.examStartDate)} icon={Target} tone="#F43F5E" />
        <StatCard label="Days to Lectures" value={daysToLectures ?? '—'} sub="31 Jul target" icon={CalendarClock} tone="#F59E0B" />
        <StatCard label="Study Streak" value={`${streak}d`} sub="consecutive days" icon={Flame} tone="#F97316" />
        <StatCard label="Readiness" value={`${readiness.toFixed(0)}%`} sub="weighted, all papers" icon={BookCheck} tone="#8B5CF6" />
        <StatCard label="Chapters Done" value={`${chaptersDone}/${chaptersTotal}`} sub="fully complete" icon={BookCheck} tone="#22C55E" />
        <StatCard label="Hours Logged" value={hoursLogged.toFixed(0)} sub="all-time recorded" icon={Clock} tone="#3B82F6" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card title="Overall Readiness" subtitle="Weighted across all papers" className="flex flex-col items-center justify-center w-full" bodyClassName="flex flex-col items-center w-full">
          <ProgressRing value={readiness} size={150} color="#8B5CF6" sublabel={readiness < 30 ? 'Just starting' : readiness < 70 ? 'Building momentum' : 'Exam ready'} />
          <div className="flex gap-2 w-full mt-4">
            <Button className="flex-1" onClick={() => setLogOpen(true)}>
              <Plus size={15} /> Log session
            </Button>
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => (stopwatch?.active ? setPage('daily') : setTimerOpen(true))}
            >
              <TimerIcon size={15} /> {stopwatch?.active ? 'Timer running…' : 'Start timer'}
            </Button>
          </div>
        </Card>

        <Card title="Lecture Completion" subtitle="Watched vs. total, per paper" className="lg:col-span-2">
          <div className="space-y-3.5">
            {subjects.map((s) => {
              const { watched, total, pct } = subjectLectureStats(s);
              return (
                <div key={s.id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-ink-300 font-medium flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                      {s.shortName} — {s.name}
                    </span>
                    <span className="tabular text-ink-500">{watched}/{total} · {pct.toFixed(0)}%</span>
                  </div>
                  <ProgressBar value={pct} color={s.color} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card
        title="Homework Completion"
        subtitle="Sums done vs. assigned, per paper"
        action={
          <button onClick={() => setPage('homework')} className="text-xs text-brand-400 hover:text-brand-500 flex items-center gap-1">
            Open Homework Tracker <ArrowRight size={13} />
          </button>
        }
      >
        {homework.total === 0 ? (
          <p className="text-sm text-ink-500 py-2">
            No homework sums set up yet. Head to the Homework Tracker to set totals per chapter.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-4 mb-4 text-xs text-ink-500">
              <span><span className="text-ink-100 font-semibold tabular">{homework.pending}</span> pending</span>
              <span><span className="text-ink-100 font-semibold tabular">{homework.done}</span>/<span className="tabular">{homework.total}</span> done</span>
              <span><span className="text-ink-100 font-semibold tabular">{homework.pct.toFixed(0)}%</span> complete</span>
            </div>
            <div className="space-y-3.5">
              {subjects.map((s) => {
                const hw = subjectHomeworkStats(s);
                if (hw.total === 0) return null;
                return (
                  <div key={s.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-ink-300 font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                        {s.shortName} — {s.name}
                      </span>
                      <span className="tabular text-ink-500">{hw.done}/{hw.total} · {hw.pct.toFixed(0)}%</span>
                    </div>
                    <ProgressBar value={hw.pct} color={s.color} />
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card title="Subject Progress" subtitle="Readiness score per paper">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="name" stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.03)' }} formatter={(v) => [`${v}%`, 'Score']} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {barData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Radar View" subtitle="Readiness by paper">
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke={GRID_COLOR} />
              <PolarAngleAxis dataKey="subject" stroke={AXIS_COLOR} fontSize={11} />
              <PolarRadiusAxis domain={[0, 100]} stroke={GRID_COLOR} fontSize={9} tick={false} axisLine={false} />
              <Radar dataKey="score" stroke="#6d6bf6" fill="#6d6bf6" fillOpacity={0.35} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, 'Score']} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Chapter Burndown" subtitle="Remaining chapters vs. ideal pace">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={burndown.series} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="date" stroke={AXIS_COLOR} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(d) => d.slice(5)} />
              <YAxis stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="ideal" name="Ideal" stroke="#717b93" strokeDasharray="4 4" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="actual" name="Actual" stroke="#22C55E" dot={{ r: 2 }} strokeWidth={2.5} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="Weekly Study Hours" subtitle="Last 8 weeks">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={weeklyData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis dataKey="week" stroke={AXIS_COLOR} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(d) => d.slice(5)} />
            <YAxis stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}h`, 'Hours']} />
            <Bar dataKey="hours" radius={[6, 6, 0, 0]} fill="#6d6bf6" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card
        title="Today's Sessions"
        subtitle={formatDateLong(today)}
        action={
          <button onClick={() => setPage('daily')} className="text-xs text-brand-400 hover:text-brand-500 flex items-center gap-1">
            Open Planner <ArrowRight size={13} />
          </button>
        }
      >
        {todaysTasks.length === 0 ? (
          <p className="text-sm text-ink-500">Nothing scheduled yet. Head to the Daily Planner to lay out today's sessions.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 min-w-0">
            {todaysTasks.map((t) => {
              const subj = subjects.find((s) => s.id === t.subjectId);
              return (
                <div key={t.id} className="bg-base-800 border border-base-700 rounded-xl p-3 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                    <span className="text-xs font-medium text-ink-100 truncate min-w-0">{t.title}</span>
                    <span className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded ${t.completed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-base-700 text-ink-500'}`}>
                      {t.completed ? 'Done' : 'Not started'}
                    </span>
                  </div>
                  <div className="text-[11px] text-ink-500">{t.startTime} – {t.endTime}</div>
                  {subj && (
                    <div className="text-[11px] mt-1 flex items-center gap-1" style={{ color: subj.color }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: subj.color }} />
                      {subj.shortName}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <QuickLogModal open={logOpen} onClose={() => setLogOpen(false)} subjects={subjects} onSave={handleLog} />
      <StartTimerModal open={timerOpen} onClose={() => setTimerOpen(false)} subjects={subjects} onStart={handleStartTimer} />
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, tone }) {
  return (
    <div className="bg-base-850 border border-base-700 rounded-2xl p-4 shadow-glow">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] uppercase tracking-wide text-ink-500">{label}</span>
        <Icon size={15} style={{ color: tone }} />
      </div>
      <div className="text-2xl font-bold font-display tabular text-ink-100">{value}</div>
      <div className="text-[11px] text-ink-500 mt-0.5 truncate">{sub}</div>
    </div>
  );
}

