import { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import Card from './shared/Card';
import { Button, Input, Select, Label, TextArea } from './shared/FormControls';
import Modal from './shared/Modal';
import ConfirmDialog from './shared/ConfirmDialog';
import { formatDateShort, todayISO } from '../utils/dates';

const AXIS_COLOR = '#717b93';
const GRID_COLOR = '#1b2230';
const tooltipStyle = { background: '#10141d', border: '1px solid #262f41', borderRadius: 10, fontSize: 12, color: '#eef1f7' };

export default function TestAnalytics({ state, setState }) {
  const { subjects, mockTests } = state;
  const [addOpen, setAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const chapterTests = useMemo(() => {
    const rows = [];
    subjects.forEach((s) => {
      s.chapters.forEach((c) => {
        ['t1', 't2'].forEach((key) => {
          const t = c[key];
          if (t?.done) {
            const pct = t.maxMarks ? (t.marks / t.maxMarks) * 100 : null;
            rows.push({ subject: s.shortName, color: s.color, chapter: c.name, label: key.toUpperCase(), marks: t.marks, maxMarks: t.maxMarks, pct });
          }
        });
      });
    });
    return rows;
  }, [subjects]);

  const mockSeries = useMemo(() => {
    return [...mockTests]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({ date: m.date, pct: m.maxMarks ? Math.round((m.marks / m.maxMarks) * 1000) / 10 : 0, name: m.name }));
  }, [mockTests]);

  const addMockTest = (entry) => {
    setState((prev) => ({ ...prev, mockTests: [...prev.mockTests, { id: `mt_${Date.now()}`, ...entry }] }));
  };

  const deleteMockTest = (id) => {
    setState((prev) => ({ ...prev, mockTests: prev.mockTests.filter((m) => m.id !== id) }));
    setDeleteId(null);
  };

  const avgPct = chapterTests.length
    ? chapterTests.filter((r) => r.pct != null).reduce((s, r) => s + r.pct, 0) / (chapterTests.filter((r) => r.pct != null).length || 1)
    : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatBlock label="Chapter tests taken" value={chapterTests.length} />
        <StatBlock label="Avg. chapter test score" value={`${avgPct.toFixed(0)}%`} />
        <StatBlock label="Mock / full tests logged" value={mockTests.length} />
      </div>

      <Card title="Mock Test Trend" subtitle="Full-syllabus & subject mocks over time">
        {mockSeries.length === 0 ? (
          <p className="text-sm text-ink-500 py-6 text-center">Log your first mock test to start the trend line.</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={mockSeries} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="date" stroke={AXIS_COLOR} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(d) => formatDateShort(d)} />
              <YAxis stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v, n, p) => [`${v}%`, p.payload.name]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="pct" name="Score %" stroke="#6d6bf6" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card
        title="Mock & Full Test Log"
        subtitle="For reference — every test result you record"
        action={<Button onClick={() => setAddOpen(true)} className="py-1.5"><Plus size={14} /> Add result</Button>}
      >
        {mockTests.length === 0 ? (
          <p className="text-sm text-ink-500 py-6 text-center">No tests logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 text-xs border-b border-base-700">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Test</th>
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Marks</th>
                  <th className="py-2 pr-3">%</th>
                  <th className="py-2 pr-3">Notes</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {[...mockTests].sort((a, b) => b.date.localeCompare(a.date)).map((m) => {
                  const subj = subjects.find((s) => s.id === m.subjectId);
                  const pct = m.maxMarks ? ((m.marks / m.maxMarks) * 100).toFixed(0) : '—';
                  return (
                    <tr key={m.id} className="border-b border-base-800 text-ink-300">
                      <td className="py-2 pr-3 tabular whitespace-nowrap">{formatDateShort(m.date)}</td>
                      <td className="py-2 pr-3 text-ink-100">{m.name}</td>
                      <td className="py-2 pr-3">
                        {subj ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: subj.color }} />
                            {subj.shortName}
                          </span>
                        ) : 'Full syllabus'}
                      </td>
                      <td className="py-2 pr-3 tabular">{m.marks}/{m.maxMarks}</td>
                      <td className="py-2 pr-3 tabular">{pct}%</td>
                      <td className="py-2 pr-3 text-ink-500 max-w-[200px] truncate">{m.notes}</td>
                      <td className="py-2">
                        <button onClick={() => setDeleteId(m.id)} className="text-ink-500 hover:text-rose-400 p-1">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Chapter Test Scores" subtitle="Pulled automatically from each chapter's T1 / T2">
        {chapterTests.length === 0 ? (
          <p className="text-sm text-ink-500 py-6 text-center">Mark a chapter test as done in the Subject Tracker and it'll show up here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-ink-500 text-xs border-b border-base-700">
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Chapter</th>
                  <th className="py-2 pr-3">Test</th>
                  <th className="py-2 pr-3">Marks</th>
                  <th className="py-2 pr-3">%</th>
                </tr>
              </thead>
              <tbody>
                {chapterTests.map((r, i) => (
                  <tr key={i} className="border-b border-base-800 text-ink-300">
                    <td className="py-2 pr-3"><span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full" style={{ background: r.color }} />{r.subject}</span></td>
                    <td className="py-2 pr-3 text-ink-100 max-w-[260px] truncate">{r.chapter}</td>
                    <td className="py-2 pr-3">{r.label}</td>
                    <td className="py-2 pr-3 tabular">{r.marks ?? '—'}/{r.maxMarks ?? '—'}</td>
                    <td className="py-2 pr-3 tabular">{r.pct != null ? `${r.pct.toFixed(0)}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AddMockTestModal open={addOpen} onClose={() => setAddOpen(false)} subjects={subjects} onSave={addMockTest} />
      <ConfirmDialog
        open={!!deleteId}
        title="Delete this test result?"
        message="This can't be undone."
        onConfirm={() => deleteMockTest(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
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

function AddMockTestModal({ open, onClose, subjects, onSave }) {
  const [date, setDate] = useState(todayISO());
  const [name, setName] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [marks, setMarks] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [notes, setNotes] = useState('');

  const reset = () => { setDate(todayISO()); setName(''); setSubjectId(''); setMarks(''); setMaxMarks(100); setNotes(''); };

  const handleSave = () => {
    if (!name.trim() || marks === '' || !maxMarks) return;
    onSave({ date, name: name.trim(), subjectId: subjectId || null, marks: Number(marks), maxMarks: Number(maxMarks), notes });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      title="Add a test result"
      footer={
        <>
          <Button variant="ghost" onClick={() => { reset(); onClose(); }}>Cancel</Button>
          <Button onClick={handleSave}>Save result</Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Date</Label><Input className="w-full" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div>
            <Label>Subject (optional)</Label>
            <Select className="w-full" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Full syllabus / mixed</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.shortName}</option>)}
            </Select>
          </div>
        </div>
        <div>
          <Label>Test name</Label>
          <Input className="w-full" placeholder="e.g. ICAI RTP — Series 1" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Marks obtained</Label><Input className="w-full" type="number" min="0" value={marks} onChange={(e) => setMarks(e.target.value)} /></div>
          <div><Label>Max marks</Label><Input className="w-full" type="number" min="1" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} /></div>
        </div>
        <div><Label>Notes (optional)</Label><TextArea className="w-full" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
      </div>
    </Modal>
  );
}
