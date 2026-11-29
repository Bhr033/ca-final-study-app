import { useState } from 'react';
import Modal from './shared/Modal';
import { Label, Input, Button, COLOR_SWATCHES } from './shared/FormControls';
import { todayISO } from '../utils/dates';

export default function AddSubjectModal({ open, onClose, onSave, existingIds }) {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [color, setColor] = useState(COLOR_SWATCHES[Math.floor(Math.random() * COLOR_SWATCHES.length)]);
  const [targetDate, setTargetDate] = useState(todayISO());
  const [error, setError] = useState('');

  const reset = () => { setName(''); setShortName(''); setColor(COLOR_SWATCHES[0]); setError(''); };

  const handleSave = () => {
    if (!name.trim() || !shortName.trim()) {
      setError('Give your subject a name and a short label.');
      return;
    }
    let id = shortName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (existingIds.includes(id)) id = `${id}-${Date.now().toString().slice(-4)}`;
    onSave({ id, name: name.trim(), shortName: shortName.trim(), color, targetDate, chapters: [], notes: '' });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title="Add a new subject"
      footer={
        <>
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button onClick={handleSave}>Add subject</Button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <Label>Subject name</Label>
          <Input className="w-full" placeholder="e.g. Strategic Performance Management" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>Short label (shown in sidebar)</Label>
          <Input className="w-full" placeholder="e.g. SPOM" maxLength={8} value={shortName} onChange={(e) => setShortName(e.target.value)} />
        </div>
        <div>
          <Label>Target completion date</Label>
          <Input className="w-full" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </div>
        <div>
          <Label>Color</Label>
          <div className="flex flex-wrap gap-2">
            {COLOR_SWATCHES.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-7 h-7 rounded-full border-2 transition-transform ${color === c ? 'border-white scale-110' : 'border-transparent'}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
        {error && <p className="text-xs text-rose-400">{error}</p>}
      </div>
    </Modal>
  );
}
