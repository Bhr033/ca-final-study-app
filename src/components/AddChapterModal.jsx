import { useState } from 'react';
import Modal from './shared/Modal';
import { Label, Input, Button } from './shared/FormControls';

export default function AddChapterModal({ open, onClose, onSave }) {
  const [name, setName] = useState('');
  const [totalLectures, setTotalLectures] = useState(3);
  const [error, setError] = useState('');

  const reset = () => { setName(''); setTotalLectures(3); setError(''); };

  const handleSave = () => {
    if (!name.trim()) {
      setError('Give the chapter a name.');
      return;
    }
    onSave({ name: name.trim(), totalLectures: Math.max(0, Number(totalLectures) || 0) });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title="Add a chapter"
      footer={
        <>
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button onClick={handleSave}>Add chapter</Button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <Label>Chapter name</Label>
          <Input
            className="w-full"
            placeholder="e.g. Ind AS 109 – Financial Instruments"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>
        <div>
          <Label>Total lectures</Label>
          <Input className="w-full" type="number" min="0" value={totalLectures} onChange={(e) => setTotalLectures(e.target.value)} />
        </div>
        {error && <p className="text-xs text-rose-400">{error}</p>}
      </div>
    </Modal>
  );
}
