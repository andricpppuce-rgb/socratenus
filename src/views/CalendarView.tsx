import React, { useState } from 'react';
import { BookOpen, Check, Plus, Trash2, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { TODAY_ISO } from '../data/initialData';
import { formatLongDate, getSubjectTextColor } from '../utils/studyHelpers';

export function CalendarView({
  onOpenCreateTaskForDate,
}: {
  onOpenCreateTaskForDate: (dateIso: string) => void;
}) {
  const {
    exams,
    tasks,
    books,
    subjects,
    toggleTask,
    deleteTask,
    deleteExam,
    openExamWorkspace,
    navigate,
  } = useStudy();
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);

  const decDays = Array.from({ length: 31 }, (_, i) => i + 1);
  const leadingBlanks = 2; // Dec 1, 2026 is Tuesday

  const selectedExams = exams.filter((e) => e.date === selectedDate);
  const selectedTasks = tasks.filter((t) => t.date === selectedDate);
  const selectedBooks = books.filter(
    (b) => b.readUntilDate === selectedDate || b.libraryReturnDate === selectedDate
  );

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            Academic Calendar
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
            December 2026 · Exams, study blocks, and assignment deadlines.
          </p>
        </div>
        <button
          onClick={() => onOpenCreateTaskForDate(selectedDate)}
          className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Schedule on {selectedDate.slice(5)}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Month Grid */}
        <section className="lg:col-span-8 card-surface rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              December 2026
            </h2>
            <div className="flex items-center gap-4 text-[12px] text-[var(--ink-muted)]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[var(--accent-lavender)]" />
                Exam
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[var(--accent-blue)]" />
                Study Session
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] text-[var(--ink-muted)] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1 font-medium">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="min-h-[86px] rounded-xl bg-[var(--bg-subtle)]/35" />
            ))}

            {decDays.map((day) => {
              const iso = `2026-12-${String(day).padStart(2, '0')}`;
              const dayExams = exams.filter((e) => e.date === iso);
              const dayTasks = tasks.filter((t) => t.date === iso);
              const dayBooks = books.filter(
                (b) => b.readUntilDate === iso || b.libraryReturnDate === iso
              );
              const isSelected = selectedDate === iso;
              const isToday = iso === TODAY_ISO;

              return (
                <div
                  key={day}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedDate(iso)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDate(iso);
                    }
                  }}
                  className={`min-h-[86px] rounded-xl border p-2 text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)]/30'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]/50'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-[12px] font-mono-tabular ${
                        isToday
                          ? 'px-1.5 py-0.5 rounded bg-[var(--accent-lavender)] text-white font-semibold'
                          : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {day}
                    </span>
                  </div>

                  {dayExams.map((ex) => (
                    <div
                      key={ex.id}
                      className="group w-full px-1.5 py-0.5 rounded bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)] text-[10.5px] font-medium flex items-center justify-between gap-1"
                    >
                      <span className="truncate">{ex.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteExam(ex.id);
                        }}
                        aria-label={`Delete exam ${ex.name}`}
                        title="Delete exam"
                        className="opacity-70 hover:opacity-100 hover:text-rose-600 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {dayTasks.slice(0, 2).map((t) => (
                    <div
                      key={t.id}
                      className={`w-full px-1.5 py-0.5 rounded bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] text-[10.5px] truncate ${
                        t.completed ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {t.title}
                    </div>
                  ))}
                  {dayBooks.slice(0, 1).map((b) => (
                    <div
                      key={b.id}
                      className="w-full px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)] text-[10.5px] truncate"
                    >
                      {b.title}
                    </div>
                  ))}
                  {dayTasks.length > 2 && (
                    <span className="text-[10px] text-[var(--ink-muted)] px-1">
                      +{dayTasks.length - 2} more
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Day Agenda Sidebar */}
        <section className="lg:col-span-4 card-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <div>
              <p className="text-[12px] text-[var(--ink-muted)]">Selected date</p>
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                {formatLongDate(selectedDate)}
              </h2>
            </div>
            <button
              onClick={() => onOpenCreateTaskForDate(selectedDate)}
              className="p-2 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
              aria-label="Add task on selected day"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {selectedExams.length > 0 && (
            <div className="space-y-2">
              <p className="text-[12px] font-medium text-[var(--ink-muted)]">Examinations</p>
              {selectedExams.map((ex) => (
                <div
                  key={ex.id}
                  className="p-3.5 rounded-xl bg-[var(--accent-lavender-soft)] text-[var(--ink-primary)] flex items-start justify-between gap-2"
                >
                  <button
                    onClick={() => openExamWorkspace(ex.id)}
                    className="text-left flex-1 min-w-0 space-y-1 hover:opacity-85"
                  >
                    <p className="text-[13.5px] font-semibold text-[var(--accent-lavender)] truncate">
                      {ex.name}
                    </p>
                    <p className="text-[12px] font-mono-tabular text-[var(--ink-secondary)]">
                      {[ex.time || null, ex.location || null].filter(Boolean).join(' · ') || 'Scheduled'}
                    </p>
                  </button>
                  <button
                    onClick={() => deleteExam(ex.id)}
                    aria-label={`Delete exam ${ex.name}`}
                    title="Delete exam"
                    className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-rose-600 hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {selectedBooks.length > 0 && (
            <div className="space-y-2">
              <p className="text-[12px] font-medium text-[var(--ink-muted)]">Books & Library</p>
              {selectedBooks.map((b) => (
                <button
                  key={b.id}
                  onClick={() => navigate('books')}
                  className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-85 transition-opacity flex items-start gap-2.5"
                >
                  <BookOpen className="w-4 h-4 text-[var(--accent-lavender)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                      {b.title}
                    </p>
                    <p className="text-[11.5px] text-[var(--ink-muted)]">
                      {b.readUntilDate === selectedDate
                        ? 'Read-until deadline'
                        : 'Library return due'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[12px] font-medium text-[var(--ink-muted)]">
              Study Sessions & Tasks ({selectedTasks.length})
            </p>
            {selectedTasks.length === 0 ? (
              <p className="text-[13px] text-[var(--ink-muted)] py-4">
                No study sessions scheduled for this date.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedTasks.map((task) => {
                  const sub = subjects.find((s) => s.id === task.subjectId);
                  return (
                    <div
                      key={task.id}
                      className="p-3 rounded-xl bg-[var(--bg-subtle)] flex items-start justify-between gap-2"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          onClick={() => toggleTask(task.id)}
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            task.completed
                              ? 'bg-[var(--accent-lavender)] border-[var(--accent-lavender)] text-white'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                          }`}
                        >
                          {task.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-[13px] ${
                              task.completed
                                ? 'line-through text-[var(--ink-muted)]'
                                : 'font-medium text-[var(--ink-primary)]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                            <span className={sub ? getSubjectTextColor(sub.accent) : ''}>
                              {sub?.code}
                            </span>{' '}
                            · <span className="font-mono-tabular">{task.timeBlock}</span>
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteTask(task.id)}
                        aria-label="Delete task"
                        className="p-1 text-[var(--ink-muted)] hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
