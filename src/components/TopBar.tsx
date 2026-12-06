import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  FileText,
  GraduationCap,
  Library,
  Moon,
  Palette,
  Plus,
  Search,
  Sun,
  Upload,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { NavPage } from '../types/study';
import { ACCENT_PRESETS, getDaysRemaining } from '../utils/studyHelpers';
import { UserAvatar } from './UserAvatar';

const PAGE_LABELS: Record<NavPage, string> = {
  home: 'Home',
  workspace: 'My Workspace',
  exams: 'Exams',
  'exam-workspace': 'Exam Workspace',
  'revision-planner': 'Revision Planner',
  calendar: 'Calendar',
  subjects: 'My Subjects',
  books: 'Books',
  documents: 'Documents',
  flashcards: 'Flashcards',
  statistics: 'Statistics',
  settings: 'Settings',
  admin: 'Admin Dashboard',
};

interface TopBarProps {
  onOpenCreateExam: () => void;
  onOpenCreateTask: () => void;
  onOpenCreateDocument: (mode?: 'note' | 'upload') => void;
  onOpenCreateBook: () => void;
}

export function TopBar({
  onOpenCreateExam,
  onOpenCreateTask,
  onOpenCreateDocument,
  onOpenCreateBook,
}: TopBarProps) {
  const {
    activePage,
    selectedExamId,
    exams,
    documents,
    books,
    tasks,
    subjects,
    notifications,
    settings,
    navigate,
    openExamWorkspace,
    openDocument,
    markAllNotificationsRead,
    markNotificationRead,
    updateSettings,
  } = useStudy();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const quickAddRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (quickAddRef.current && !quickAddRef.current.contains(target)) setQuickAddOpen(false);
      if (themeRef.current && !themeRef.current.contains(target)) setThemeOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeExam = exams.find((e) => e.id === selectedExamId);

  const q = query.trim().toLowerCase();
  const matchedExams = q
    ? exams.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedDocs = q
    ? documents.filter((d) => d.title.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedTasks = q
    ? tasks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedSubjects = q
    ? subjects
        .filter(
          (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
        )
        .slice(0, 3)
    : [];
  const matchedBooks = q
    ? books
        .filter(
          (b) =>
            b.title.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q)
        )
        .slice(0, 3)
    : [];
  const hasResults =
    matchedExams.length +
      matchedDocs.length +
      matchedTasks.length +
      matchedSubjects.length +
      matchedBooks.length >
    0;

  return (
    <header className="h-14 sticky top-0 z-30 px-6 flex items-center justify-between gap-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      {/* Left: Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0 text-[13.5px]">
        <button
          onClick={() => navigate('home')}
          className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
        >
          STUDYSPACE
        </button>
        <span className="text-[var(--ink-muted)]">/</span>
        {activePage === 'exam-workspace' && activeExam ? (
          <>
            <button
              onClick={() => navigate('exams')}
              className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
            >
              Exams
            </button>
            <span className="text-[var(--ink-muted)]">/</span>
            <span className="font-medium text-[var(--ink-primary)] truncate">
              {activeExam.name}
            </span>
          </>
        ) : (
          <span className="font-medium text-[var(--ink-primary)] truncate">
            {PAGE_LABELS[activePage]}
          </span>
        )}
      </div>

      {/* Center: Live Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search exams, books, notes, subjects, tasks..."
            aria-label="Search workspace"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--bg-subtle)] border border-transparent focus:border-[var(--border-hairline)] focus:bg-[var(--bg-surface)] text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
          />
        </div>

        {searchOpen && q.length > 0 && (
          <div className="absolute left-0 right-0 top-11 card-surface rounded-xl shadow-lg p-2 z-50 max-h-96 overflow-y-auto">
            {!hasResults ? (
              <div className="px-3 py-6 text-center text-[13px] text-[var(--ink-muted)]">
                No matching exams, documents, or tasks for “{query}”.
              </div>
            ) : (
              <div className="space-y-2">
                {matchedExams.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      Exams
                    </p>
                    {matchedExams.map((exam) => (
                      <button
                        key={exam.id}
                        onClick={() => {
                          openExamWorkspace(exam.id);
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-subtle)] transition-colors"
                      >
                        <span className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                          {exam.name}
                        </span>
                        <span className="text-[12px] font-mono-tabular text-[var(--accent-lavender)] shrink-0 ml-3">
                          {getDaysRemaining(exam.date)}d left
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedDocs.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      Documents
                    </p>
                    {matchedDocs.map((doc) => (
                      <button
                        key={doc.id}
                        onClick={() => {
                          openDocument(doc.id);
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-subtle)] transition-colors"
                      >
                        <span className="text-[13px] text-[var(--ink-primary)] truncate">
                          {doc.title}
                        </span>
                        <span className="text-[12px] text-[var(--ink-muted)] shrink-0 ml-3">
                          {doc.type}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedSubjects.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      Subjects
                    </p>
                    {matchedSubjects.map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => {
                          navigate('subjects', sub.id);
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-subtle)] transition-colors"
                      >
                        <span className="text-[13px] text-[var(--ink-primary)] truncate">
                          {sub.code} · {sub.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedBooks.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      Books & Library
                    </p>
                    {matchedBooks.map((book) => (
                      <button
                        key={book.id}
                        onClick={() => {
                          navigate('books');
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-subtle)] transition-colors"
                      >
                        <span className="text-[13px] text-[var(--ink-primary)] truncate">
                          {book.title}
                        </span>
                        <span className="text-[12px] font-mono-tabular text-[var(--ink-muted)] shrink-0 ml-3">
                          {book.readUntilDate}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedTasks.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      Study Sessions & Tasks
                    </p>
                    {matchedTasks.map((task) => (
                      <button
                        key={task.id}
                        onClick={() => {
                          navigate('calendar');
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-[var(--bg-subtle)] transition-colors"
                      >
                        <span className="text-[13px] text-[var(--ink-primary)] truncate">
                          {task.title}
                        </span>
                        <span className="text-[12px] font-mono-tabular text-[var(--ink-muted)] shrink-0 ml-3">
                          {task.date}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Quick Add, Notifications, User Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Quick Add */}
        <div ref={quickAddRef} className="relative">
          <button
            onClick={() => setQuickAddOpen((v) => !v)}
            className="h-9 px-3.5 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium flex items-center gap-1.5 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Quick add</span>
          </button>

          {quickAddOpen && (
            <div className="absolute right-0 top-11 w-52 card-surface rounded-xl shadow-lg p-1.5 z-50">
              <button
                onClick={() => {
                  setQuickAddOpen(false);
                  onOpenCreateExam();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <GraduationCap className="w-4 h-4 text-[var(--accent-lavender)]" />
                <span>Add an exam</span>
              </button>
              <button
                onClick={() => {
                  setQuickAddOpen(false);
                  onOpenCreateTask();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <Calendar className="w-4 h-4 text-[var(--accent-blue)]" />
                <span>Add study task</span>
              </button>
              <button
                onClick={() => {
                  setQuickAddOpen(false);
                  onOpenCreateBook();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <Library className="w-4 h-4 text-[var(--accent-lavender)]" />
                <span>Add a book</span>
              </button>
              <button
                onClick={() => {
                  setQuickAddOpen(false);
                  onOpenCreateDocument('note');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <FileText className="w-4 h-4 text-[var(--ink-secondary)]" />
                <span>Create a note</span>
              </button>
              <button
                onClick={() => {
                  setQuickAddOpen(false);
                  onOpenCreateDocument('upload');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <Upload className="w-4 h-4 text-[var(--ink-secondary)]" />
                <span>Upload document</span>
              </button>
            </div>
          )}
        </div>

        {/* Light / Dark Mode Toggle */}
        <button
          onClick={() =>
            updateSettings({
              themeMode: settings.themeMode === 'dark' ? 'warm' : 'dark',
            })
          }
          aria-label={
            settings.themeMode === 'dark'
              ? 'Switch to light mode'
              : 'Switch to dark mode'
          }
          title={
            settings.themeMode === 'dark'
              ? 'Switch to light mode'
              : 'Switch to dark mode'
          }
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
        >
          {settings.themeMode === 'dark' ? (
            <Sun className="w-[18px] h-[18px]" />
          ) : (
            <Moon className="w-[18px] h-[18px]" />
          )}
        </button>

        {/* Accent Color Picker */}
        <div ref={themeRef} className="relative">
          <button
            onClick={() => setThemeOpen((v) => !v)}
            aria-label="Customize colors"
            title="Customize colors"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <Palette className="w-[18px] h-[18px]" />
          </button>

          {themeOpen && (
            <div className="absolute right-0 top-11 w-60 card-surface rounded-xl shadow-lg p-3 z-50 space-y-3">
              <div>
                <p className="text-[12px] font-medium text-[var(--ink-muted)] mb-2">
                  Accent Color
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {ACCENT_PRESETS.map((preset) => {
                    const active = (settings.accentColor || 'lavender') === preset.id;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => updateSettings({ accentColor: preset.id })}
                        className={`px-2 py-1.5 rounded-lg border text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                          active
                            ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)] text-[var(--ink-primary)]'
                            : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.swatch }}
                        />
                        <span className="truncate">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border-hairline)]">
                <p className="text-[12px] font-medium text-[var(--ink-muted)] mb-2">
                  Mode
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'warm', label: 'Warm' },
                      { id: 'crisp', label: 'Crisp' },
                      { id: 'dark', label: 'Dark' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => updateSettings({ themeMode: m.id })}
                      className={`py-1.5 rounded-lg border text-[12px] font-medium transition-colors ${
                        settings.themeMode === m.id
                          ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)] text-[var(--ink-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="relative w-9 h-9 rounded-lg flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent-lavender)] text-white text-[10px] font-mono-tabular font-medium flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 w-80 card-surface rounded-xl shadow-lg p-2 z-50">
              <div className="px-2.5 py-2 flex items-center justify-between border-b border-[var(--border-hairline)]">
                <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-[12px] text-[var(--accent-lavender)] hover:underline flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-hairline)]">
                {notifications.length === 0 ? (
                  <p className="px-3 py-6 text-center text-[12.5px] text-[var(--ink-muted)]">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.targetPage) navigate(n.targetPage, n.targetId);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2.5 hover:bg-[var(--bg-subtle)] transition-colors ${
                        n.read ? 'opacity-70' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[12.5px] font-medium text-[var(--ink-primary)]">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                          {n.time}
                        </span>
                      </div>
                      <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
                        {n.detail}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <button
          onClick={() => navigate('settings')}
          className="flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-lg hover:bg-[var(--bg-subtle)] transition-colors"
          title="Profile & Settings"
        >
          <UserAvatar name={settings.name} avatarUrl={settings.avatarUrl} size="sm" />
          <span className="hidden sm:inline text-[13px] font-medium text-[var(--ink-primary)] whitespace-nowrap">
            {settings.name.split(' ')[0]}
          </span>
        </button>
      </div>
    </header>
  );
}
