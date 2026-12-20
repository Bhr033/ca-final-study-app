import { useEffect, useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Save } from 'lucide-react';
import Card from './shared/Card';
import { Button, Input, Label } from './shared/FormControls';
import ConfirmDialog from './shared/ConfirmDialog';
import CloudSyncPanel from './CloudSyncPanel';
import AppUpdatePanel from './AppUpdatePanel';
import ReminderPanel from './ReminderPanel';
import { emptyState } from '../data/seedData';
import { normalizeState } from '../utils/storage';
import { saveTextFile } from '../utils/native';

export default function DataManager({ state, setState, cloudSync, appUpdate }) {
  const { settings, subjects, studyLog, dailyTasks, mockTests, weeklyTargets, monthlyTargets } = state;
  const [draft, setDraft] = useState(settings);
  const [resetOpen, setResetOpen] = useState(false);
  const [importMsg, setImportMsg] = useState('');
  const fileRef = useRef(null);

  // When settings change from another device, refresh the form so a later
  // Save can't overwrite the newer values with stale ones.
  useEffect(() => { setDraft(settings); }, [settings]);

  const saveSettings = () => setState((prev) => ({ ...prev, settings: draft }));

  const handleExport = async () => {
    try {
      const result = await saveTextFile(
        `ca-final-os-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(state, null, 2)
      );
      if (result === 'shared') setImportMsg('Backup ready — choose where to save it (Drive, Files, WhatsApp…).');
    } catch (err) {
      setImportMsg(`Could not export: ${err.message || err}`);
    }
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.subjects) throw new Error('Not a valid backup file.');
        setState(normalizeState(parsed));
        setImportMsg('Backup restored successfully.');
      } catch (err) {
        setImportMsg(`Could not import: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setState(structuredClone(emptyState));
    setResetOpen(false);
  };

  const counts = {
    subjects: subjects.length,
    chapters: subjects.reduce((s, subj) => s + subj.chapters.length, 0),
    studyLogs: studyLog.length,
    plannerSessions: dailyTasks.length,
    mockTests: mockTests.length,
    weeklyTargets: weeklyTargets.length,
    monthlyTargets: monthlyTargets.length,
  };

  return (
    <div className="space-y-5">
      {appUpdate && <AppUpdatePanel update={appUpdate} />}
      <Card title="Exam Settings" subtitle="These dates power the countdowns and the chapter burndown chart">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label>Your name / attempt label</Label>
            <Input className="w-full" value={draft.studentName} onChange={(e) => setDraft({ ...draft, studentName: e.target.value })} />
          </div>
          <div>
            <Label>Attempt</Label>
            <Input className="w-full" value={draft.attempt} onChange={(e) => setDraft({ ...draft, attempt: e.target.value })} />
          </div>
          <div>
            <Label>Exam start date</Label>
            <Input className="w-full" type="date" value={draft.examStartDate} onChange={(e) => setDraft({ ...draft, examStartDate: e.target.value })} />
          </div>
          <div>
            <Label>All lectures finished by</Label>
            <Input className="w-full" type="date" value={draft.lecturesDeadline} onChange={(e) => setDraft({ ...draft, lecturesDeadline: e.target.value })} />
          </div>
          <div>
            <Label>Buffer week ends</Label>
            <Input className="w-full" type="date" value={draft.lecturesBufferEnd} onChange={(e) => setDraft({ ...draft, lecturesBufferEnd: e.target.value })} />
          </div>
        </div>
        <Button className="mt-4" onClick={saveSettings}><Save size={15} /> Save settings</Button>
      </Card>

      <Card title="Your Data, At a Glance">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(counts).map(([k, v]) => (
            <div key={k} className="bg-base-800/60 border border-base-700 rounded-xl p-3">
              <div className="text-xl font-bold font-display tabular text-ink-100">{v}</div>
              <div className="text-[11px] text-ink-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Backup & Restore" subtitle="Everything lives in this browser's local storage — export regularly so you never lose progress">
        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={handleExport}><Download size={15} /> Export backup (.json)</Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json,text/plain" className="hidden" onChange={handleImportFile} />
        </div>
        {importMsg && <p className="text-xs text-ink-500 mt-3">{importMsg}</p>}
      </Card>

      <Card title="Cloud Sync" subtitle="Optional — keep this data in sync across your phone, laptop, etc. via your own free Firebase account">
        <CloudSyncPanel {...cloudSync} />
      </Card>

      <Card title="Study reminders" subtitle="A notification every 2 hours to remind you to study">
        <ReminderPanel />
      </Card>

      <Card title="Reset" subtitle="Wipe everything and start over from the default syllabus">
        <Button variant="danger" onClick={() => setResetOpen(true)}><RotateCcw size={15} /> Reset all data</Button>
      </Card>

      <ConfirmDialog
        open={resetOpen}
        title="Reset all data?"
        message="This permanently deletes every subject, chapter, log, and test result in this browser, and restores the default syllabus. Export a backup first if you're not sure."
        onConfirm={handleReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
