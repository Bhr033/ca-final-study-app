import { useState } from 'react';
import { Play } from 'lucide-react';
import Modal from './shared/Modal';
import { Label, Select, Button } from './shared/FormControls';

export default function StartTimerModal({ open, onClose, subjects, onStart }) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [chapterId, setChapterId] = useState('');

  const subject = subjects.find((s) => s.id === subjectId);

  const reset = () => { setSubjectId(subjects[0]?.id || ''); setChapterId(''); };

  const handleStart = () => {
    if (!subjectId) return;
    onStart(subjectId, chapterId || null);
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title="Start a Study Timer"
      footer={
        <>
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button onClick={handleStart}><Play size={15} /> Start Timer</Button>
        </>
      }
    >
      <div className="space-y-3">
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
        <p className="text-xs text-ink-500">
          The timer keeps running even if you switch pages — a small bar at the bottom lets you pause or
          complete it from anywhere.
        </p>
      </div>
    </Modal>
  );
}
