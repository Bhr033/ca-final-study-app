import { useMemo, useState } from 'react';
import { Plus, Settings2, Search } from 'lucide-react';
import Card from './shared/Card';
import ProgressBar from './shared/ProgressBar';
import { Button, Input } from './shared/FormControls';
import ChapterRow from './ChapterRow';
import AddSubjectModal from './AddSubjectModal';
import EditSubjectModal from './EditSubjectModal';
import AddChapterModal from './AddChapterModal';
import ConfirmDialog from './shared/ConfirmDialog';
import { subjectProgress, subjectLectureStats } from '../utils/calculations';
import { formatDateLong, daysUntil, todayISO } from '../utils/dates';
import { startStopwatch, pauseStopwatch, resumeStopwatch, resetStopwatch, buildCompletionLog } from '../utils/stopwatch';

export default function SubjectTracker({ state, setState, activeId, setActiveId, onOpenFullscreen }) {
  const { subjects, stopwatch } = state;
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [editSubjectOpen, setEditSubjectOpen] = useState(false);
  const [addChapterOpen, setAddChapterOpen] = useState(false);
  const [deleteChapterId, setDeleteChapterId] = useState(null);
  const [deleteSubjectId, setDeleteSubjectId] = useState(null);
  const [filter, setFilter] = useState('');

  const active = subjects.find((s) => s.id === activeId) || subjects[0];

  const filteredChapters = useMemo(() => {
    if (!active) return [];
    if (!filter.trim()) return active.chapters;
    return active.chapters.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));
  }, [active, filter]);

  const updateSubjects = (fn) => setState((prev) => ({ ...prev, subjects: fn(prev.subjects) }));

  const addSubject = (subject) => {
    updateSubjects((subs) => [...subs, subject]);
    setActiveId(subject.id);
  };

  const saveSubjectEdit = (id, fields) => {
    updateSubjects((subs) => subs.map((s) => (s.id === id ? { ...s, ...fields } : s)));
  };

  const confirmDeleteSubject = () => {
    updateSubjects((subs) => subs.filter((s) => s.id !== deleteSubjectId));
    if (activeId === deleteSubjectId) {
      const remaining = subjects.filter((s) => s.id !== deleteSubjectId);
      setActiveId(remaining[0]?.id);
    }
    setDeleteSubjectId(null);
    setEditSubjectOpen(false);
  };

  const addChapter = ({ name, totalLectures }) => {
    updateSubjects((subs) =>
      subs.map((s) =>
        s.id !== activeId
          ? s
          : {
              ...s,
              chapters: [
                ...s.chapters,
                {
                  id: `c_${Date.now()}`,
                  name,
                  totalLectures,
                  lecturesWatched: 0,
                  sm: false,
                  facultyNotes: false,
                  qb: false,
                  r1: false,
                  r2: false,
                  r3: false,
                  t1: { done: false, marks: null, maxMarks: 25, date: null },
                  t2: { done: false, marks: null, maxMarks: 25, date: null },
                  notes: '',
                  hwTotal: 0,
                  hwDone: 0,
                },
              ],
            }
      )
    );
  };

  const updateChapter = (chapterId, fields) => {
    updateSubjects((subs) =>
      subs.map((s) =>
        s.id !== activeId
          ? s
          : { ...s, chapters: s.chapters.map((c) => (c.id === chapterId ? { ...c, ...fields } : c)) }
      )
    );
  };

  const deleteChapter = (chapterId) => {
    updateSubjects((subs) =>
      subs.map((s) => (s.id !== activeId ? s : { ...s, chapters: s.chapters.filter((c) => c.id !== chapterId) }))
    );
    setDeleteChapterId(null);
  };

  // --- Stopwatch: start/pause/resume/complete right from a chapter row ---
  const setStopwatch = (sw) => setState((prev) => ({ ...prev, stopwatch: sw }));

  const handleStartTimer = (chapterId) => {
    if (stopwatch.active) return; // another timer is already running — finish it first
    setStopwatch(startStopwatch(activeId, chapterId));
  };
  const handlePauseTimer = () => setStopwatch(pauseStopwatch(stopwatch));
  const handleResumeTimer = () => setStopwatch(resumeStopwatch(stopwatch));
  const handleCompleteTimer = () => {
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

  if (!active) {
    return (
      <Card title="No subjects yet">
        <p className="text-sm text-ink-500 mb-3">Add your first paper to start tracking chapters.</p>
        <Button onClick={() => setAddSubjectOpen(true)}><Plus size={15} /> Add subject</Button>
        <AddSubjectModal open={addSubjectOpen} onClose={() => setAddSubjectOpen(false)} onSave={addSubject} existingIds={subjects.map((s) => s.id)} />
      </Card>
    );
  }

  const progress = subjectProgress(active);
  const { watched, total } = subjectLectureStats(active);
  const daysLeft = daysUntil(active.targetDate);

  return (
    <div className="space-y-5">
      {/* Subject tabs */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
        {subjects.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveId(s.id)}
            className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-colors
              ${s.id === activeId ? 'bg-base-800 border-base-600 text-ink-100' : 'bg-transparent border-base-700 text-ink-500 hover:text-ink-100'}`}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
            {s.shortName}
          </button>
        ))}
        <button
          onClick={() => setAddSubjectOpen(true)}
          className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border border-dashed border-base-600 text-ink-500 hover:text-ink-100 hover:border-brand-500 transition-colors"
        >
          <Plus size={15} /> Add subject
        </button>
      </div>

      {/* Subject header + per-subject notes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold font-display shrink-0" style={{ background: `${active.color}22`, color: active.color }}>
                {active.shortName.slice(0, 3).toUpperCase()}
              </div>
              <div>
                <h2 className="font-display font-bold text-ink-100">{active.name}</h2>
                <p className="text-xs text-ink-500">
                  Target: {formatDateLong(active.targetDate)} {daysLeft != null && `· ${daysLeft >= 0 ? `${daysLeft}d left` : `${Math.abs(daysLeft)}d overdue`}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xl font-bold font-display tabular" style={{ color: active.color }}>{progress.toFixed(0)}%</div>
                <div className="text-[11px] text-ink-500">{watched}/{total} lectures</div>
              </div>
              <button onClick={() => setEditSubjectOpen(true)} className="text-ink-500 hover:text-ink-100 p-2 rounded-lg hover:bg-base-700">
                <Settings2 size={17} />
              </button>
            </div>
          </div>
          <div className="mt-3"><ProgressBar value={progress} color={active.color} height={6} /></div>
        </Card>

        <SubjectNotes key={active.id} subject={active} onChange={(notes) => saveSubjectEdit(active.id, { notes })} />
      </div>

      {/* Chapters */}
      <Card
        title={`Chapters (${active.chapters.length})`}
        action={
          <div className="flex items-center gap-2">
            <div className="relative hidden sm:block">
              <Search size={14} className="absolute left-2.5 top-2.5 text-ink-500" />
              <Input placeholder="Filter chapters…" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-8 py-1.5 w-44" />
            </div>
            <Button onClick={() => setAddChapterOpen(true)} className="py-1.5"><Plus size={14} /> Add chapter</Button>
          </div>
        }
      >
        <div className="sm:hidden mb-3">
          <Input className="w-full" placeholder="Filter chapters…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        {filteredChapters.length === 0 ? (
          <p className="text-sm text-ink-500 py-6 text-center">
            {active.chapters.length === 0 ? 'No chapters yet — add your first one.' : 'No chapters match that filter.'}
          </p>
        ) : (
          <div className="space-y-2">
            {filteredChapters.map((c) => (
              <ChapterRow
                key={c.id}
                chapter={c}
                color={active.color}
                onUpdate={updateChapter}
                onDelete={setDeleteChapterId}
                timer={stopwatch}
                onStartTimer={() => handleStartTimer(c.id)}
                onPauseTimer={handlePauseTimer}
                onResumeTimer={handleResumeTimer}
                onCompleteTimer={handleCompleteTimer}
                onOpenFullscreen={onOpenFullscreen}
              />
            ))}
          </div>
        )}
      </Card>

      <AddSubjectModal open={addSubjectOpen} onClose={() => setAddSubjectOpen(false)} onSave={addSubject} existingIds={subjects.map((s) => s.id)} />
      <EditSubjectModal
        open={editSubjectOpen}
        onClose={() => setEditSubjectOpen(false)}
        subject={active}
        onSave={saveSubjectEdit}
        onDelete={(id) => setDeleteSubjectId(id)}
      />
      <AddChapterModal open={addChapterOpen} onClose={() => setAddChapterOpen(false)} onSave={addChapter} />
      <ConfirmDialog
        open={!!deleteChapterId}
        title="Delete chapter?"
        message="This removes the chapter and all its tracked progress. This can't be undone."
        onConfirm={() => deleteChapter(deleteChapterId)}
        onCancel={() => setDeleteChapterId(null)}
      />
      <ConfirmDialog
        open={!!deleteSubjectId}
        title="Delete subject?"
        message="This removes the subject and every chapter inside it. This can't be undone."
        onConfirm={confirmDeleteSubject}
        onCancel={() => setDeleteSubjectId(null)}
      />
    </div>
  );
}

function SubjectNotes({ subject, onChange }) {
  return (
    <Card title="Subject Notes" subtitle={`Private to ${subject.shortName} — switches with the tab`}>
      <textarea
        value={subject.notes || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Amendment updates, faculty tips, areas to revisit for ${subject.shortName}…`}
        rows={6}
        className="w-full bg-base-900 border border-base-700 rounded-lg px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 outline-none focus:border-brand-500 resize-none min-h-[140px]"
      />
    </Card>
  );
}
