import React from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  Home,
  Layers,
  LayoutGrid,
  Library,
  LogOut,
  Settings,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStudy } from '../context/StudyContext';
import { NavPage } from '../types/study';
import { getDaysRemaining, getExamProgress } from '../utils/studyHelpers';

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'workspace', label: 'My Workspace', icon: LayoutGrid },
  { id: 'exams', label: 'Exams', icon: GraduationCap },
  { id: 'revision-planner', label: 'Revision Planner', icon: Clock },
  { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
  { id: 'subjects', label: 'My Subjects', icon: BookOpen },
  { id: 'books', label: 'Books', icon: Library },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const { isAdmin, logout } = useAuth();
  const {
    activePage,
    navigate,
    sidebarCollapsed,
    setSidebarCollapsed,
    exams,
    openExamWorkspace,
    settings,
  } = useStudy();

  const navItems: NavItem[] = isAdmin
    ? [...PRIMARY_NAV, { id: 'admin', label: 'Admin', icon: Shield }]
    : PRIMARY_NAV;

  const nextExam = [...exams]
    .filter((e) => getDaysRemaining(e.date) >= 0)
    .sort((a, b) => getDaysRemaining(a.date) - getDaysRemaining(b.date))[0];

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={`shrink-0 h-screen sticky top-0 flex flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-[width] duration-200 ease-out select-none ${
        sidebarCollapsed ? 'w-[68px]' : 'w-[248px]'
      }`}
    >
      {/* Brand + Collapse Control */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
        {!sidebarCollapsed && (
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-lavender)] rounded-md"
          >
            <div className="w-7 h-7 rounded-lg bg-[var(--accent-lavender)] text-white flex items-center justify-center font-display font-bold text-sm tracking-tight shrink-0">
              S
            </div>
            <span className="font-display font-semibold text-[15px] tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
              STUDYSPACE
            </span>
          </button>
        )}
        {sidebarCollapsed && (
          <button
            onClick={() => navigate('home')}
            aria-label="STUDYSPACE Home"
            className="w-7 h-7 mx-auto rounded-lg bg-[var(--accent-lavender)] text-white flex items-center justify-center font-display font-bold text-sm tracking-tight"
          >
            S
          </button>
        )}
        {!sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {sidebarCollapsed && (
        <div className="px-2 pt-2 flex justify-center">
          <button
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            className="w-full py-1.5 flex items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activePage === item.id ||
            (item.id === 'exams' && activePage === 'exam-workspace');
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13.5px] font-medium transition-colors duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon className="w-[17px] h-[17px] shrink-0 stroke-[1.8]" />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Next Exam Mini Summary, Term Footer & Sign out */}
      {!sidebarCollapsed ? (
        <div className="p-3 border-t border-[var(--border-hairline)] space-y-2.5">
          {nextExam && (
            <button
              onClick={() => openExamWorkspace(nextExam.id)}
              className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-90 transition-opacity"
            >
              <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] mb-1">
                <span>Next exam</span>
                <span className="font-mono-tabular font-medium text-[var(--accent-lavender)]">
                  {getDaysRemaining(nextExam.date)}d left
                </span>
              </div>
              <p className="text-[13px] font-medium text-[var(--ink-primary)] truncate mb-2">
                {nextExam.name}
              </p>
              <div className="h-1.5 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-lavender)] transition-all duration-300"
                  style={{ width: `${getExamProgress(nextExam).percent}%` }}
                />
              </div>
            </button>
          )}
          <div className="px-1 flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
            <span className="truncate">{settings.semester || settings.university || 'Workspace'}</span>
            <span className="font-mono-tabular shrink-0">{settings.studyStreakDays}d streak</span>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[var(--ink-secondary)] hover:text-rose-600 hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Log out</span>
          </button>
        </div>
      ) : (
        <div className="p-2 border-t border-[var(--border-hairline)] flex justify-center">
          <button
            type="button"
            onClick={() => void logout()}
            title="Log out"
            aria-label="Log out"
            className="w-10 h-9 rounded-lg flex items-center justify-center text-[var(--ink-secondary)] hover:text-rose-600 hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      )}
    </aside>
  );
}

