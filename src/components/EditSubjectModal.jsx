import { useEffect, useState } from 'react';
import Modal from './shared/Modal';
import { Label, Input, Button, COLOR_SWATCHES } from './shared/FormControls';

export default function EditSubjectModal({ open, onClose, subject, onSave, onDelete }) {
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [color, setColor] = useState('');
  const [targetDate, setTargetDate] = useState('');

  useEffect(() => {
    if (subject) {
      setName(subject.name);
      setShortName(subject.shortName);
      setColor(subject.color);
      setTargetDate(subject.targetDate);
    }
  }, [subject]);

  if (!subject) return null;

  const handleSave = () => {
    onSave(subject.id, { name: name.trim(), shortName: shortName.trim(), color, targetDate });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit subject"
      footer={
        <div className="flex w-full justify-between">
          <Button variant="danger" onClick={() => onDelete(subject.id)}>Delete subject</Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave}>Save changes</Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <div>
          <Label>Subject name</Label>
          <Input className="w-full" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>Short label</Label>
          <Input className="w-full" maxLength={8} value={shortName} onChange={(e) => setShortName(e.target.value)} />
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
      </div>
    </Modal>
  );
}
