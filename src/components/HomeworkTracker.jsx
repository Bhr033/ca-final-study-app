import { useMemo, useState } from 'react';
import { Search, ListChecks } from 'lucide-react';
import Card from './shared/Card';
import ProgressBar from './shared/ProgressBar';
import { Input } from './shared/FormControls';
import { subjectHomeworkStats, overallHomeworkStats, chapterHomeworkPct } from '../utils/calculations';

export default function HomeworkTracker({ state, setState }) {
  const { subjects } = state;
  const [activeId, setActiveId] = useState(subjects[0]?.id);
  const [filter, setFilter] = useState('');

  const active = subjects.find((s) => s.id === activeId) || subjects[0];

  const filteredChapters = useMemo(() => {
    if (!active) return [];
    if (!filter.trim()) return active.chapters;
    return active.chapters.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));
  }, [active, filter]);

  const overall = useMemo(() => overallHomeworkStats(subjects), [subjects]);

  const updateChapter = (chapterId, fields) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id !== activeId ? s : { ...s, chapters: s.chapters.map((c) => (c.id === chapterId ? { ...c, ...fields } : c)) }
      ),
    }));
  };

  if (!active) {
    return (
      <Card title="No subjects yet">
        <p className="text-sm text-ink-500">Add a subject in Subject Tracker first — its chapters will show up here automatically.</p>
      </Card>
    );
  }

  const stats = subjectHomeworkStats(active);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatBlock label="Pending sums (all papers)" value={overall.pending} />
        <StatBlock label="Total sums assigned" value={overall.total} />
        <StatBlock label="Completion" value={`${overall.pct.toFixed(0)}%`} accent={overall.pct >= 100 && overall.total > 0} />
      </div>

      {/* Subject tabs */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
        {subjects.map((s) => {
          const sStats = subjectHomeworkStats(s);
          return (
            <button
              key={s.id}
              onClick={() => setActiveId(s.id)}
              className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors
                ${s.id === activeId ? 'bg-base-800 border-base-600 text-ink-100' : 'bg-transparent border-base-700 text-ink-500 hover:text-ink-100'}`}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              {s.shortName}
              {sStats.pending > 0 && (
                <span className="text-[10px] bg-base-700 text-ink-300 rounded-full px-1.5 py-0.5 tabular">{sStats.pending}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Subject summary */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold font-display shrink-0"
              style={{ background: `${active.color}22`, color: active.color }}
            >
              <ListChecks size={18} />
            </div>
            <div>
              <h2 className="font-display font-bold text-ink-100">{active.name}</h2>
              <p className="text-xs text-ink-500">{stats.pending} sum{stats.pending === 1 ? '' : 's'} pending of {stats.total} assigned</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold font-display tabular" style={{ color: active.color }}>{stats.pct.toFixed(0)}%</div>
            <div className="text-[11px] text-ink-500">{stats.done}/{stats.total} done</div>
          </div>
        </div>
        <div className="mt-3"><ProgressBar value={stats.pct} color={active.color} height={6} /></div>
      </Card>

      {/* Chapters */}
      <Card
        title={`Chapters (${active.chapters.length})`}
        action={
          <div className="relative hidden sm:block">
            <Search size={14} className="absolute left-2.5 top-2.5 text-ink-500" />
            <Input placeholder="Filter chapters…" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-8 py-1.5 w-44" />
          </div>
        }
      >
        <div className="sm:hidden mb-3">
          <Input className="w-full" placeholder="Filter chapters…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        {filteredChapters.length === 0 ? (
          <p className="text-sm text-ink-500 py-6 text-center">
            {active.chapters.length === 0 ? 'This subject has no chapters yet — add some in Subject Tracker.' : 'No chapters match that filter.'}
          </p>
        ) : (
          <div className="space-y-2">
            {filteredChapters.map((c) => (
              <HomeworkChapterRow key={c.id} chapter={c} color={active.color} onUpdate={updateChapter} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function HomeworkChapterRow({ chapter, color, onUpdate }) {
  const pct = chapterHomeworkPct(chapter);
  const pending = Math.max(0, (chapter.hwTotal || 0) - (chapter.hwDone || 0));

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-base-800/60 border border-base-700 rounded-xl px-4 py-3 hover:border-base-600 transition-colors">
      <span className="w-2 h-2 rounded-full shrink-0 hidden sm:block" style={{ background: color }} />
      <span className="text-sm text-ink-100 font-medium flex-1 min-w-0 truncate" title={chapter.name}>{chapter.name}</span>

      <div className="flex items-center gap-1.5 shrink-0">
        <Input
          type="number" min="0" value={chapter.hwDone || 0}
          onChange={(e) => onUpdate(chapter.id, { hwDone: Math.max(0, Number(e.target.value) || 0) })}
          className="w-16 py-1 text-center"
        />
        <span className="text-ink-500 text-sm">/</span>
        <Input
          type="number" min="0" value={chapter.hwTotal || 0}
          onChange={(e) => onUpdate(chapter.id, { hwTotal: Math.max(0, Number(e.target.value) || 0) })}
          className="w-16 py-1 text-center"
        />
        <span className="text-xs text-ink-500 hidden md:inline">sums done/total</span>
      </div>

      <div className="flex items-center gap-2 sm:w-36 shrink-0">
        <ProgressBar value={pct} color={color} />
        <span className="text-xs tabular text-ink-300 w-8 text-right">{pct.toFixed(0)}%</span>
      </div>

      <span
        className={`text-[11px] font-medium rounded-full px-2 py-0.5 shrink-0 tabular ${
          pending > 0 ? 'bg-amber-500/15 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'
        }`}
      >
        {pending > 0 ? `${pending} pending` : 'Clear'}
      </span>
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
