import { useState } from 'react';
import { Trash2, Pencil, Check, X, ChevronDown, ChevronUp, Play, Pause, Maximize2 } from 'lucide-react';
import ProgressBar from './shared/ProgressBar';
import { Input } from './shared/FormControls';
import { chapterProgress } from '../utils/calculations';
import { useElapsedMs, formatElapsed } from '../utils/stopwatch';

function CheckPill({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-1.5 cursor-pointer select-none">
      <input type="checkbox" className="pill" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-xs text-ink-300">{label}</span>
    </label>
  );
}

export default function ChapterRow({ chapter, color, onUpdate, onDelete, timer, onStartTimer, onPauseTimer, onResumeTimer, onCompleteTimer, onOpenFullscreen }) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(chapter.name);
  const [expanded, setExpanded] = useState(false);

  const progress = chapterProgress(chapter);
  const isThisTimer = timer?.active && timer.chapterId === chapter.id;
  const elapsedMs = useElapsedMs(isThisTimer ? timer : null);

  const patch = (fields) => onUpdate(chapter.id, fields);
  const patchTest = (key, fields) => onUpdate(chapter.id, { [key]: { ...chapter[key], ...fields } });

  const saveName = () => {
    if (nameDraft.trim()) patch({ name: nameDraft.trim() });
    setEditingName(false);
  };

  return (
    <div
      className={`bg-base-800/60 border rounded-xl px-4 py-3 transition-colors ${
        isThisTimer ? 'border-brand-500 ring-1 ring-brand-500/40' : 'border-base-700 hover:border-base-600'
      }`}
    >
      <div className="flex items-center gap-3">
        <button onClick={() => setExpanded((e) => !e)} className="text-ink-500 hover:text-ink-100 shrink-0">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />

        {editingName ? (
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <Input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveName()}
              autoFocus
              className="py-1 flex-1"
            />
            <button onClick={saveName} className="text-emerald-400 hover:text-emerald-300 p-1"><Check size={15} /></button>
            <button onClick={() => { setNameDraft(chapter.name); setEditingName(false); }} className="text-ink-500 hover:text-ink-100 p-1"><X size={15} /></button>
          </div>
        ) : (
          <button
            onClick={() => setExpanded((e) => !e)}
            className="text-sm text-ink-100 font-medium truncate flex-1 min-w-0 text-left"
            title={chapter.name}
          >
            {chapter.name}
          </button>
        )}

        <div className="hidden sm:flex items-center gap-2 w-32 shrink-0">
          <ProgressBar value={progress} color={color} />
          <span className="text-xs tabular text-ink-300 w-9 text-right">{progress.toFixed(0)}%</span>
        </div>

        <ChapterTimerControl
          isThisTimer={isThisTimer}
          timerActive={!!timer?.active}
          elapsedMs={elapsedMs}
          running={timer?.running}
          color={color}
          onStart={onStartTimer}
          onPause={onPauseTimer}
          onResume={onResumeTimer}
          onComplete={onCompleteTimer}
          onOpenFullscreen={onOpenFullscreen}
        />

        {!editingName && (
          <button onClick={() => setEditingName(true)} className="text-ink-500 hover:text-ink-100 p-1 shrink-0">
            <Pencil size={14} />
          </button>
        )}
        <button onClick={() => onDelete(chapter.id)} className="text-ink-500 hover:text-rose-400 p-1 shrink-0">
          <Trash2 size={14} />
        </button>
      </div>

      <div className="sm:hidden mt-2 flex items-center gap-2">
        <ProgressBar value={progress} color={color} />
        <span className="text-xs tabular text-ink-300 w-9 text-right">{progress.toFixed(0)}%</span>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-base-700 space-y-3">
          {/* Lectures */}
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-ink-500 w-28 shrink-0">Lectures</span>
            <div className="flex items-center gap-1.5">
              <Input
                type="number" min="0" value={chapter.lecturesWatched}
                onChange={(e) => patch({ lecturesWatched: Math.max(0, Number(e.target.value) || 0) })}
                className="w-16 py-1 text-center"
              />
              <span className="text-ink-500 text-sm">/</span>
              <Input
                type="number" min="0" value={chapter.totalLectures}
                onChange={(e) => patch({ totalLectures: Math.max(0, Number(e.target.value) || 0) })}
                className="w-16 py-1 text-center"
              />
              <span className="text-xs text-ink-500">lectures (editable goal)</span>
            </div>
          </div>

          {/* Study material */}
          <div className="flex items-center gap-4 flex-wrap">
            <span className="text-xs text-ink-500 w-28 shrink-0">Study material</span>
            <CheckPill checked={chapter.sm} onChange={(v) => patch({ sm: v })} label="Institute SM" />
            <CheckPill checked={chapter.facultyNotes} onChange={(v) => patch({ facultyNotes: v })} label="Faculty Notes" />
            <CheckPill checked={chapter.qb} onChange={(v) => patch({ qb: v })} label="Question Bank" />
          </div>

          {/* Revisions */}
          <div className="flex items-center gap-4 flex-wrap">
            <span className="text-xs text-ink-500 w-28 shrink-0">Revisions</span>
            <CheckPill checked={chapter.r1} onChange={(v) => patch({ r1: v })} label="R1" />
            <CheckPill checked={chapter.r2} onChange={(v) => patch({ r2: v })} label="R2" />
            <CheckPill checked={chapter.r3} onChange={(v) => patch({ r3: v })} label="R3" />
          </div>

          {/* Tests */}
          <div className="flex items-start gap-4 flex-wrap">
            <span className="text-xs text-ink-500 w-28 shrink-0 pt-1.5">Chapter tests</span>
            {['t1', 't2'].map((key) => (
              <div key={key} className="flex items-center gap-2 bg-base-900/60 border border-base-700 rounded-lg px-2.5 py-1.5">
                <CheckPill
                  checked={chapter[key].done}
                  onChange={(v) => patchTest(key, { done: v })}
                  label={key.toUpperCase()}
                />
                <Input
                  type="number" min="0" placeholder="marks"
                  value={chapter[key].marks ?? ''}
                  onChange={(e) => patchTest(key, { marks: e.target.value === '' ? null : Number(e.target.value) })}
                  className="w-16 py-1 text-center"
                />
                <span className="text-ink-500 text-xs">/</span>
                <Input
                  type="number" min="0"
                  value={chapter[key].maxMarks ?? ''}
                  onChange={(e) => patchTest(key, { maxMarks: e.target.value === '' ? null : Number(e.target.value) })}
                  className="w-14 py-1 text-center"
                />
              </div>
            ))}
          </div>

          <div>
            <span className="text-xs text-ink-500">Notes</span>
            <textarea
              value={chapter.notes}
              onChange={(e) => patch({ notes: e.target.value })}
              placeholder="Tricky areas, amendments to revisit, anything for next revision…"
              rows={2}
              className="w-full mt-1 bg-base-900 border border-base-700 rounded-lg px-3 py-2 text-sm text-ink-100 placeholder:text-ink-500 outline-none focus:border-brand-500 resize-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ChapterTimerControl({ isThisTimer, timerActive, elapsedMs, running, color, onStart, onPause, onResume, onComplete, onOpenFullscreen }) {
  if (isThisTimer) {
    return (
      <div className="flex items-center gap-1.5 shrink-0 bg-base-900/70 border border-base-700 rounded-lg pl-2.5 pr-1 py-1">
        <span className="text-xs font-semibold tabular" style={{ color }}>{formatElapsed(elapsedMs)}</span>
        {onOpenFullscreen && (
          <button onClick={onOpenFullscreen} title="Full screen" className="hidden sm:inline-flex text-ink-300 hover:text-ink-100 p-1 rounded hover:bg-base-700">
            <Maximize2 size={12} />
          </button>
        )}
        {running ? (
          <button onClick={onPause} title="Pause" className="text-ink-300 hover:text-ink-100 p-1 rounded hover:bg-base-700">
            <Pause size={13} />
          </button>
        ) : (
          <button onClick={onResume} title="Resume" className="text-ink-300 hover:text-ink-100 p-1 rounded hover:bg-base-700">
            <Play size={13} />
          </button>
        )}
        <button onClick={onComplete} title="Complete & log hours" className="text-emerald-400 hover:text-emerald-300 p-1 rounded hover:bg-base-700">
          <Check size={14} />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onStart}
      disabled={timerActive}
      title={timerActive ? 'Finish your current timer first' : 'Start a study timer for this chapter'}
      className={`shrink-0 p-1.5 rounded-lg transition-colors ${
        timerActive ? 'text-ink-500/40 cursor-not-allowed' : 'text-ink-500 hover:text-brand-400 hover:bg-base-700'
      }`}
    >
      <Play size={14} />
    </button>
  );
}
