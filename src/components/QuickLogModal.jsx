import { useState } from 'react';
import Modal from './shared/Modal';
import { Label, Input, Select, TextArea, Button } from './shared/FormControls';
import { todayISO } from '../utils/dates';

export default function QuickLogModal({ open, onClose, subjects, onSave }) {
  const [date, setDate] = useState(todayISO());
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [hours, setHours] = useState('');
  const [notes, setNotes] = useState('');

  const reset = () => { setDate(todayISO()); setSubjectId(subjects[0]?.id || ''); setHours(''); setNotes(''); };

  const handleSave = () => {
    const h = parseFloat(hours);
    if (!h || h <= 0) return;
    onSave({ date, subjectId, hours: h, notes });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title="Log a study session"
      footer={
        <>
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button onClick={handleSave}>Save session</Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Date</Label>
            <Input className="w-full" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Hours studied</Label>
            <Input className="w-full" type="number" step="0.25" min="0" placeholder="e.g. 2.5" value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Subject</Label>
          <Select className="w-full" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.shortName} — {s.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Notes (optional)</Label>
          <TextArea className="w-full" rows={2} placeholder="What did you cover?" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}
