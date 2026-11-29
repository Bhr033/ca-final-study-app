import { useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Card from './shared/Card';
import ProgressBar from './shared/ProgressBar';
import { Input } from './shared/FormControls';
import { HourHeatmapRow, HourHeatmapLabels } from './shared/HourHeatmap';
import { startOfWeekSunday, addDays, weekLabel, todayISO, dayName, formatDateShort } from '../utils/dates';

const AXIS_COLOR = '#717b93';
const GRID_COLOR = '#1b2230';
const tooltipStyle = { background: '#10141d', border: '1px solid #262f41', borderRadius: 10, fontSize: 12, color: '#eef1f7' };

export default function WeeklyReview({ state, setState }) {
  const { subjects, studyLog, weeklyTargets, dailyTasks } = state;
  const thisSunday = startOfWeekSunday(todayISO());

  const weekStart = state._weekStart || thisSunday;
  const setWeekStart = (ws) => setState((prev) => ({ ...prev, _weekStart: ws }));

  const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const weekEnd = weekDates[6];

  const dailyTotals = useMemo(
    () =>
      weekDates.map((d) => ({
        day: dayName(d),
        date: d,
        hours: studyLog.filter((l) => l.date === d).reduce((s, l) => s + Number(l.hours || 0), 0),
      })),
    [weekDates, studyLog]
  );

  // Item 4: pull the Daily Planner's scheduled sessions into the weekly view.
  const scheduleByDay = useMemo(
    () =>
      weekDates.map((d) => {
        const tasks = dailyTasks.filter((t) => t.date === d);
        const completed = tasks.filter((t) => t.completed).length;
        return { date: d, planned: tasks.length, completed };
      }),
    [weekDates, dailyTasks]
  );
  const weekPlannedTotal = scheduleByDay.reduce((s, d) => s + d.planned, 0);
  const weekCompletedTotal = scheduleByDay.reduce((s, d) => s + d.completed, 0);
  const weekSchedulePct = weekPlannedTotal ? (weekCompletedTotal / weekPlannedTotal) * 100 : 0;

  // Hour-of-day heatmap across the week (timer-logged sessions only — see Daily Planner).
  const hourBucketsByDay = useMemo(
    () =>
      weekDates.map((d) => {
        const agg = {};
        studyLog
          .filter((l) => l.date === d && l.source === 'stopwatch' && l.hourBuckets)
          .forEach((l) => Object.entries(l.hourBuckets).forEach(([h, m]) => { agg[h] = (agg[h] || 0) + m; }));
        return { date: d, buckets: agg };
      }),
    [weekDates, studyLog]
  );
  const weekHasHourData = hourBucketsByDay.some((d) => Object.values(d.buckets).some((m) => m > 0));

  const achievedBySubject = (subjectId) =>
    studyLog
      .filter((l) => l.subjectId === subjectId && l.date >= weekStart && l.date <= weekEnd)
      .reduce((s, l) => s + Number(l.hours || 0), 0);

  const targetFor = (subjectId) =>
    weeklyTargets.find((t) => t.weekStart === weekStart && t.subjectId === subjectId)?.targetHours ?? 0;

  const setTarget = (subjectId, hours) => {
    setState((prev) => {
      const existing = prev.weeklyTargets.find((t) => t.weekStart === weekStart && t.subjectId === subjectId);
      if (existing) {
        return {
          ...prev,
          weeklyTargets: prev.weeklyTargets.map((t) =>
            t.weekStart === weekStart && t.subjectId === subjectId ? { ...t, targetHours: hours } : t
          ),
        };
      }
      return {
        ...prev,
        weeklyTargets: [...prev.weeklyTargets, { id: `wt_${Date.now()}_${subjectId}`, weekStart, subjectId, targetHours: hours }],
      };
    });
  };

  const totalTarget = subjects.reduce((s, subj) => s + targetFor(subj.id), 0);
  const totalAchieved = subjects.reduce((s, subj) => s + achievedBySubject(subj.id), 0);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-center justify-between">
          <button onClick={() => setWeekStart(addDays(weekStart, -7))} className="text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700">
            <ChevronLeft size={18} />
          </button>
          <div className="text-center">
            <div className="font-display font-bold text-ink-100">{weekLabel(weekStart)}</div>
            <button onClick={() => setWeekStart(thisSunday)} className="text-xs text-brand-400 hover:text-brand-500">Jump to this week</button>
          </div>
          <button onClick={() => setWeekStart(addDays(weekStart, 7))} className="text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700">
            <ChevronRight size={18} />
          </button>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatBlock label="Target this week" value={`${totalTarget.toFixed(1)}h`} />
        <StatBlock label="Achieved this week" value={`${totalAchieved.toFixed(1)}h`} accent={totalAchieved >= totalTarget && totalTarget > 0} />
      </div>

      <Card title="Daily Breakdown" subtitle="Hours logged each day — Sunday through Saturday">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={dailyTotals} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid stroke={GRID_COLOR} vertical={false} />
            <XAxis dataKey="day" stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}h`, 'Hours']} />
            <Bar dataKey="hours" radius={[6, 6, 0, 0]} fill="#6d6bf6" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card
        title="Weekly Schedule Progress"
        subtitle={`Planned sessions from the Daily Planner, day by day · ${weekCompletedTotal}/${weekPlannedTotal} done (${weekSchedulePct.toFixed(0)}%)`}
      >
        {weekPlannedTotal === 0 ? (
          <p className="text-sm text-ink-500 py-4 text-center">No sessions planned this week yet — add some in the Daily Planner.</p>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {scheduleByDay.map(({ date, planned, completed }) => {
              const pct = planned ? (completed / planned) * 100 : 0;
              return (
                <div key={date} className="bg-base-800/60 border border-base-700 rounded-xl p-2.5 text-center">
                  <div className="text-[10px] text-ink-500 uppercase">{dayName(date)}</div>
                  <div className="text-xs text-ink-300 tabular mb-1.5">{formatDateShort(date)}</div>
                  <div className="text-sm font-semibold tabular text-ink-100">{completed}/{planned}</div>
                  <ProgressBar value={pct} color="#6d6bf6" height={4} trackClassName="mt-1.5" />
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card title="Weekly Hour Heatmap" subtitle="When this week's timer-logged hours happened, day by day">
        {!weekHasHourData ? (
          <p className="text-sm text-ink-500 py-4 text-center">
            No timer sessions logged this week yet. Use the Study Timer in the Daily Planner and the pattern shows up here.
          </p>
        ) : (
          <div className="space-y-1.5">
            {hourBucketsByDay.map(({ date, buckets }) => (
              <div key={date} className="flex items-center gap-2">
                <span className="text-[10px] text-ink-500 uppercase w-8 shrink-0">{dayName(date)}</span>
                <div className="flex-1">
                  <HourHeatmapRow minutesByHour={buckets} cellClassName="h-4" />
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <span className="w-8 shrink-0" />
              <div className="flex-1"><HourHeatmapLabels /></div>
            </div>
          </div>
        )}
      </Card>

      <Card title="Targets by Subject" subtitle="Set a weekly hour goal, watch it fill in automatically">
        <div className="space-y-4">
          {subjects.map((s) => {
            const target = targetFor(s.id);
            const achieved = achievedBySubject(s.id);
            const pct = target > 0 ? Math.min(100, (achieved / target) * 100) : 0;
            return (
              <div key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2 w-44 shrink-0">
                  <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                  <span className="text-sm text-ink-100 font-medium truncate">{s.shortName}</span>
                </div>
                <div className="flex-1">
                  <ProgressBar value={pct} color={s.color} />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-ink-500 shrink-0 w-40 justify-end">
                  <span className="tabular text-ink-300">{achieved.toFixed(1)}h /</span>
                  <Input
                    type="number" min="0" step="0.5"
                    value={target}
                    onChange={(e) => setTarget(s.id, Math.max(0, Number(e.target.value) || 0))}
                    className="w-16 py-1 text-center"
                  />
                  <span>h</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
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
