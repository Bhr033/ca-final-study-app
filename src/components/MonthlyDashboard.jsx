import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Card from './shared/Card';
import ProgressBar from './shared/ProgressBar';
import { Input } from './shared/FormControls';
import { monthLabel, todayISO, startOfMonth } from '../utils/dates';

function heatColor(hours) {
  if (!hours) return '#141925';
  if (hours < 1) return '#1e3a3a';
  if (hours < 2) return '#14635f';
  if (hours < 4) return '#0f9b8e';
  return '#22d3b8';
}

export default function MonthlyDashboard({ state, setState }) {
  const { subjects, studyLog, monthlyTargets } = state;
  const currentMonth = startOfMonth(todayISO());
  const month = state._month || currentMonth;
  const setMonth = (m) => setState((prev) => ({ ...prev, _month: m }));

  const [year, mo] = month.split('-').map(Number);
  const daysInMonth = new Date(year, mo, 0).getDate();
  const firstWeekday = (new Date(year, mo - 1, 1).getDay() + 6) % 7; // Mon=0

  const dayHours = useMemo(() => {
    const map = {};
    studyLog.forEach((l) => {
      if (l.date.startsWith(month)) map[l.date] = (map[l.date] || 0) + Number(l.hours || 0);
    });
    return map;
  }, [studyLog, month]);

  const monthHoursTotal = Object.values(dayHours).reduce((s, h) => s + h, 0);
  const daysStudied = Object.values(dayHours).filter((h) => h > 0).length;
  const avgPerActiveDay = daysStudied ? monthHoursTotal / daysStudied : 0;

  const shiftMonth = (delta) => {
    const d = new Date(year, mo - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const achievedBySubject = (subjectId) =>
    studyLog.filter((l) => l.subjectId === subjectId && l.date.startsWith(month)).reduce((s, l) => s + Number(l.hours || 0), 0);

  const targetFor = (subjectId) =>
    monthlyTargets.find((t) => t.month === month && t.subjectId === subjectId)?.targetHours ?? 0;

  const setTarget = (subjectId, hours) => {
    setState((prev) => {
      const existing = prev.monthlyTargets.find((t) => t.month === month && t.subjectId === subjectId);
      if (existing) {
        return { ...prev, monthlyTargets: prev.monthlyTargets.map((t) => (t.month === month && t.subjectId === subjectId ? { ...t, targetHours: hours } : t)) };
      }
      return { ...prev, monthlyTargets: [...prev.monthlyTargets, { id: `mt_${Date.now()}_${subjectId}`, month, subjectId, targetHours: hours }] };
    });
  };

  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(`${month}-${String(d).padStart(2, '0')}`);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex items-center justify-between">
          <button onClick={() => shiftMonth(-1)} className="text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700">
            <ChevronLeft size={18} />
          </button>
          <div className="text-center">
            <div className="font-display font-bold text-ink-100">{monthLabel(month)}</div>
            <button onClick={() => setMonth(currentMonth)} className="text-xs text-brand-400 hover:text-brand-500">Jump to this month</button>
          </div>
          <button onClick={() => shiftMonth(1)} className="text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700">
            <ChevronRight size={18} />
          </button>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatBlock label="Hours this month" value={monthHoursTotal.toFixed(1)} />
        <StatBlock label="Days studied" value={`${daysStudied}/${daysInMonth}`} />
        <StatBlock label="Avg. per active day" value={`${avgPerActiveDay.toFixed(1)}h`} />
      </div>

      <Card title="Study Heatmap" subtitle="Darker = more hours logged that day">
        <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <span key={i} className="text-[10px] text-ink-500">{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((date, i) =>
            date ? (
              <div
                key={date}
                title={`${date}: ${(dayHours[date] || 0).toFixed(1)}h`}
                className="aspect-square rounded-md flex items-center justify-center text-[10px] tabular text-ink-300/70"
                style={{ background: heatColor(dayHours[date]) }}
              >
                {Number(date.slice(-2))}
              </div>
            ) : (
              <div key={`blank-${i}`} />
            )
          )}
        </div>
      </Card>

      <Card title="Targets by Subject" subtitle="Monthly hour goal vs. what you've actually logged">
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
                <div className="flex-1"><ProgressBar value={pct} color={s.color} /></div>
                <div className="flex items-center gap-1.5 text-xs text-ink-500 shrink-0 w-40 justify-end">
                  <span className="tabular text-ink-300">{achieved.toFixed(1)}h /</span>
                  <Input type="number" min="0" step="1" value={target} onChange={(e) => setTarget(s.id, Math.max(0, Number(e.target.value) || 0))} className="w-16 py-1 text-center" />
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

function StatBlock({ label, value }) {
  return (
    <div className="bg-base-850 border border-base-700 rounded-2xl p-4">
      <div className="text-[11px] uppercase tracking-wide text-ink-500 mb-1">{label}</div>
      <div className="text-2xl font-bold font-display tabular text-ink-100">{value}</div>
    </div>
  );
}
