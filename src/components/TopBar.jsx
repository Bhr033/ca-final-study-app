import { Check, Download, HardDrive } from 'lucide-react';
import { MobileNavTrigger } from './Sidebar';
import { daysUntil } from '../utils/dates';
import { syncStatusMeta } from '../utils/syncStatus';

const PAGE_TITLES = {
  dashboard: ['Command Center', "Today's readiness, at a glance"],
  subjects: ['Subject Tracker', 'Chapters, lectures, revisions & tests'],
  homework: ['Homework Tracker', 'Sums pending, chapter by chapter'],
  tests: ['Test Analytics', 'Chapter tests & mock results'],
  daily: ['Daily Planner', 'Plan today, log it, build the streak'],
  weekly: ['Weekly Review', 'Set targets, track the week'],
  monthly: ['Monthly Dashboard', 'Zoom out and check the pace'],
  data: ['Data Manager', 'Backup, restore, or reset your data'],
};

export default function TopBar({ page, settings, savedAt, onMenuClick, syncStatus, appUpdate }) {
  const [title, subtitle] = PAGE_TITLES[page] || ['', ''];
  const daysToExam = daysUntil(settings.examStartDate);
  const daysToLectures = daysUntil(settings.lecturesDeadline);

  return (
    <div className="sticky top-0 z-30 bg-base-950/90 backdrop-blur border-b border-base-700">
      <div className="flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-4 lg:px-8 min-h-16 py-1.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <MobileNavTrigger onClick={onMenuClick} />
          <div className="min-w-0">
            <h1 className="font-display font-bold text-base sm:text-lg leading-tight text-ink-100 break-words">{title}</h1>
            <p className="text-xs text-ink-500 hidden sm:block truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <Chip label="Exam" value={daysToExam != null ? `${daysToExam}d` : '—'} tone="rose" />
          <Chip label="Lectures" value={daysToLectures != null ? `${daysToLectures}d` : '—'} tone="amber" />
          <UpdateButton update={appUpdate} />
          <SyncIndicator status={syncStatus} />
          <SaveIndicator savedAt={savedAt} />
        </div>
      </div>
    </div>
  );
}

function Chip({ label, value, tone, className = '' }) {
  const tones = {
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  };
  return (
    <div className={`flex items-center gap-1 sm:gap-1.5 border rounded-lg px-1.5 sm:px-2.5 py-1.5 text-xs ${tones[tone]} ${className}`}>
      <span className="text-[10px] uppercase tracking-wide opacity-70 hidden md:inline">{label}</span>
      <span className="font-semibold tabular whitespace-nowrap">{value}</span>
    </div>
  );
}

// Cloud sync status. The text label is always visible (not just on wider
// screens) since this is exactly the thing the person wants to be able to
// glance at and trust, on any device — icon-only would be easy to miss or
// misread. The exact wording per state lives in one place
// (utils/syncStatus.js) so this chip and the Data Manager panel can never
// disagree with each other.
function SyncIndicator({ status }) {
  if (!status || status === 'unavailable') return null;
  const meta = syncStatusMeta(status);
  const Icon = meta.icon;
  return (
    <div
      title={meta.label}
      className="flex items-center gap-1 sm:gap-1.5 border rounded-lg px-1.5 sm:px-2.5 py-1.5 text-xs"
      style={{ borderColor: `${meta.color}33`, background: `${meta.color}14`, color: meta.color }}
    >
      <Icon size={13} className={`shrink-0 ${meta.spin ? 'animate-spin' : ''}`} />
      <span className="font-medium whitespace-nowrap">{meta.short}</span>
    </div>
  );
}

function SaveIndicator({ savedAt }) {
  return (
    <div className="hidden md:flex items-center gap-1.5 text-xs text-ink-500 border border-base-700 rounded-lg px-2.5 py-1.5">
      {savedAt ? <Check size={13} className="text-emerald-400" /> : <HardDrive size={13} />}
      <span>{savedAt ? 'Saved' : 'Saving…'}</span>
    </div>
  );
}

// One-tap "Update available" button (Android app only). Appears when a newer
// APK has been published; tapping it downloads and starts the install.
function UpdateButton({ update }) {
  if (!update?.supported) return null;
  const { status, progress, install } = update;
  if (!['available', 'downloading', 'installing', 'needs-permission'].includes(status)) return null;
  const working = status === 'downloading' || status === 'installing';
  return (
    <button
      onClick={install}
      disabled={working}
      className="flex items-center gap-1 sm:gap-1.5 border rounded-lg px-1.5 sm:px-2.5 py-1.5 text-xs font-semibold bg-brand-500 text-white border-brand-500 shadow-lg shadow-brand-500/20 disabled:opacity-80"
    >
      <Download size={13} className={working ? 'animate-bounce' : ''} />
      <span className="whitespace-nowrap">{status === 'downloading' ? `${progress}%` : status === 'installing' ? 'Installing…' : 'Update'}</span>
    </button>
  );
}
