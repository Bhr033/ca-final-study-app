import {
  LayoutDashboard, BookOpen, ClipboardCheck, CalendarDays, CalendarRange,
  BarChart3, Database, GraduationCap, X, Menu, Flame, ListChecks,
} from 'lucide-react';
import { subjectProgress } from '../utils/calculations';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
  { id: 'subjects', label: 'Subject Tracker', icon: BookOpen },
  { id: 'homework', label: 'Homework Tracker', icon: ListChecks },
  { id: 'tests', label: 'Test Analytics', icon: ClipboardCheck },
  { id: 'daily', label: 'Daily Planner', icon: CalendarDays },
  { id: 'weekly', label: 'Weekly Review', icon: CalendarRange },
  { id: 'monthly', label: 'Monthly Dashboard', icon: BarChart3 },
  { id: 'data', label: 'Data Manager', icon: Database },
];

export default function Sidebar({ page, setPage, subjects, settings, streak, mobileOpen, setMobileOpen, timerActive }) {
  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-base-900 border-r border-base-700 flex flex-col z-50 transition-transform duration-200
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        <div className="flex items-center justify-between px-4 h-16 border-b border-base-700 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shrink-0">
              <GraduationCap size={18} className="text-white" />
            </div>
            <div>
              <div className="font-display font-bold text-sm leading-tight text-ink-100">CA Final OS</div>
              <div className="text-[11px] text-ink-500 leading-tight">{settings.attempt}</div>
            </div>
          </div>
          <button className="lg:hidden text-ink-500 hover:text-ink-100" onClick={() => setMobileOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-none px-3 py-4">
          <div className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setPage(item.id); setMobileOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                    ${active ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' : 'text-ink-300 hover:bg-base-800 hover:text-ink-100'}`}
                >
                  <Icon size={16} className="shrink-0" />
                  <span className="text-left flex-1">{item.label}</span>
                  {item.id === 'daily' && timerActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 px-3">
            <div className="text-[11px] font-semibold text-ink-500 uppercase tracking-wide mb-2">Papers</div>
            <div className="space-y-2.5">
              {subjects.map((s) => {
                const pct = subjectProgress(s);
                return (
                  <button
                    key={s.id}
                    onClick={() => { setPage('subjects'); setMobileOpen(false); }}
                    className="w-full text-left group"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5 text-ink-300 group-hover:text-ink-100 truncate">
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: s.color }} />
                        {s.shortName}
                      </span>
                      <span className="tabular text-ink-500">{pct.toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 bg-base-700 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: s.color }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="px-4 py-3 border-t border-base-700 flex items-center gap-2 text-xs text-ink-300 shrink-0">
          <Flame size={14} className={streak > 0 ? 'text-amber-400' : 'text-ink-500'} />
          <span>{streak} day streak</span>
        </div>
      </aside>
    </>
  );
}

export function MobileNavTrigger({ onClick }) {
  return (
    <button onClick={onClick} className="lg:hidden text-ink-300 hover:text-ink-100 p-2 -ml-2">
      <Menu size={22} />
    </button>
  );
}
