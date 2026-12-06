import React, { useState } from 'react';
import { Calendar as CalendarIcon, LayoutGrid, List, Plus, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  formatLongDate,
  formatShortDate,
  getCountdownLabel,
  getDaysRemaining,
  getExamProgress,
  getSubjectBarColor,
  getSubjectTextColor,
} from '../utils/studyHelpers';

type ViewMode = 'card' | 'list' | 'calendar';

export function ExamsView({ onOpenCreateExam }: { onOpenCreateExam: () => void }) {
  const { exams, subjects, openExamWorkspace, deleteExam } = useStudy();
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const filteredExams = [...exams]
    .filter((e) => subjectFilter === 'all' || e.subjectId === subjectFilter)
    .sort((a, b) => getDaysRemaining(a.date) - getDaysRemaining(b.date));

  // Build December 2026 calendar grid (Dec 1, 2026 is a Tuesday)
  const decDays = Array.from({ length: 31 }, (_, i) => i + 1);
  const leadingBlanks = 2; // Sun, Mon before Dec 1 (Tue)

  return (
    <div className="max-w-[1180px] mx-auto px-6 py-7 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            Exams
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
            Track countdowns, chapter mastery, and dedicated exam workspaces.
          </p>
        </div>

        <button
          onClick={onOpenCreateExam}
          className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Exam
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter exams by subject"
            className="h-9 px-3 rounded-lg card-surface text-[13px] text-[var(--ink-primary)] focus:outline-none"
          >
            <option value="all">All subjects ({exams.length})</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Segmented View Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
          <button
            onClick={() => setViewMode('card')}
            className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium flex items-center gap-1.5 transition-colors ${
              viewMode === 'card'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Cards
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium flex items-center gap-1.5 transition-colors ${
              viewMode === 'list'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium flex items-center gap-1.5 transition-colors ${
              viewMode === 'calendar'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            Calendar
          </button>
        </div>
      </div>

      {/* Card View */}
      {viewMode === 'card' && (
        filteredExams.length === 0 ? (
          <div className="card-surface rounded-2xl p-12 text-center space-y-3">
            <h2 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
              No exams yet
            </h2>
            <p className="text-[14px] text-[var(--ink-secondary)]">
              Create your first exam to organize chapters, study notes, and countdowns.
            </p>
            <button
              onClick={onOpenCreateExam}
              className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Create Exam
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredExams.map((exam) => {
              const sub = subjects.find((s) => s.id === exam.subjectId);
              const days = getDaysRemaining(exam.date);
              const prog = getExamProgress(exam);
              return (
                <div
                  key={exam.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openExamWorkspace(exam.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openExamWorkspace(exam.id);
                    }
                  }}
                  className="text-left card-surface rounded-2xl p-5 hover:border-[var(--accent-lavender)] transition-colors flex flex-col justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
                      <span className={sub ? getSubjectTextColor(sub.accent) : ''}>
                        {sub ? `${sub.code} · ` : ''}
                        {exam.difficulty}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[var(--accent-lavender)]">
                        {getCountdownLabel(days)}
                      </span>
                    </div>

                    <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">
                      {exam.name}
                    </h2>

                    <p className="text-[13px] text-[var(--ink-secondary)] line-clamp-2">
                      {exam.description}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)]">
                      <span className="font-mono-tabular">{formatLongDate(exam.date)}</span>
                      <span className="font-mono-tabular">
                        {prog.completed}/{prog.total} chapters
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${sub ? getSubjectBarColor(sub.accent) : 'bg-[var(--accent-lavender)]'}`}
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--ink-muted)]">{exam.location || 'Location TBA'}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-medium text-[var(--ink-primary)]">
                          {prog.percent}% ready
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteExam(exam.id);
                          }}
                          aria-label={`Delete ${exam.name}`}
                          className="p-1 rounded text-[var(--ink-muted)] hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="card-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[12px] text-[var(--ink-muted)]">
                  <th className="py-3 px-5 font-medium">Exam</th>
                  <th className="py-3 px-4 font-medium">Subject</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Countdown</th>
                  <th className="py-3 px-4 font-medium">Chapters</th>
                  <th className="py-3 px-5 font-medium text-right">Revision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
                {filteredExams.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 px-5 text-center text-[var(--ink-muted)]">
                      No exams added yet. Click “Create Exam” to add your first exam.
                    </td>
                  </tr>
                ) : (
                  filteredExams.map((exam) => {
                    const sub = subjects.find((s) => s.id === exam.subjectId);
                    const days = getDaysRemaining(exam.date);
                    const prog = getExamProgress(exam);
                    return (
                      <tr
                        key={exam.id}
                        onClick={() => openExamWorkspace(exam.id)}
                        className="hover:bg-[var(--bg-subtle)] cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-5 font-medium text-[var(--ink-primary)]">
                          {exam.name}
                        </td>
                        <td className="py-3.5 px-4 text-[var(--ink-secondary)]">
                          {sub ? `${sub.code} · ${sub.name}` : 'General'}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular text-[var(--ink-secondary)]">
                          {formatShortDate(exam.date)}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular font-medium text-[var(--accent-lavender)]">
                          {getCountdownLabel(days)}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular text-[var(--ink-secondary)]">
                          {prog.completed}/{prog.total}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono-tabular font-medium text-[var(--ink-primary)]">
                          {prog.percent}%
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="card-surface rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              December 2026 Examination Schedule
            </h2>
            <span className="text-[12.5px] text-[var(--ink-muted)]">
              Click any exam to open its workspace
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center text-[12px] text-[var(--ink-muted)] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1 font-medium">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`b-${i}`} className="min-h-[92px] rounded-xl bg-[var(--bg-subtle)]/40" />
            ))}
            {decDays.map((day) => {
              const iso = `2026-12-${String(day).padStart(2, '0')}`;
              const dayExams = filteredExams.filter((e) => e.date === iso);
              const isToday = day === 1;
              return (
                <div
                  key={day}
                  className={`min-h-[92px] rounded-xl border p-2 flex flex-col gap-1.5 ${
                    isToday
                      ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)]/35'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <span
                    className={`text-[12px] font-mono-tabular ${
                      isToday
                        ? 'font-semibold text-[var(--accent-lavender)]'
                        : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {day}
                  </span>
                  {dayExams.map((ex) => (
                    <div
                      key={ex.id}
                      className="p-1.5 rounded-lg bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)] text-[11.5px] font-medium leading-tight flex items-center justify-between gap-1"
                    >
                      <button
                        onClick={() => openExamWorkspace(ex.id)}
                        className="text-left truncate flex-1 hover:opacity-80"
                      >
                        {ex.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExam(ex.id)}
                        aria-label={`Delete exam ${ex.name}`}
                        title="Delete exam"
                        className="opacity-70 hover:opacity-100 hover:text-rose-600 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
