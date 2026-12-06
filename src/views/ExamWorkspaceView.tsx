import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  FileText,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ChapterConfidence } from '../types/study';
import {
  formatLongDate,
  formatShortDate,
  getCountdownLabel,
  getDaysRemaining,
  getExamProgress,
} from '../utils/studyHelpers';

export function ExamWorkspaceView({
  onOpenCreateTaskForExam,
}: {
  onOpenCreateTaskForExam: (examId: string) => void;
}) {
  const {
    exams,
    subjects,
    tasks,
    documents,
    decks,
    selectedExamId,
    navigate,
    deleteExam,
    toggleExamChapter,
    setChapterConfidence,
    addExamChapter,
    deleteExamChapter,
    updateExamStudyNotes,
    toggleTask,
    openDocument,
  } = useStudy();

  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterHours, setNewChapterHours] = useState(2.5);

  const exam = exams.find((e) => e.id === selectedExamId) ?? exams[0];
  if (!exam) {
    return (
      <div className="max-w-[960px] mx-auto px-6 py-12 text-center space-y-3">
        <p className="text-[15px] text-[var(--ink-secondary)]">
          No exam selected.
        </p>
        <button
          onClick={() => navigate('exams')}
          className="px-4 py-2 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium"
        >
          Back to Exams
        </button>
      </div>
    );
  }

  const subject = subjects.find((s) => s.id === exam.subjectId);
  const daysRemaining = getDaysRemaining(exam.date);
  const progress = getExamProgress(exam);
  const examTasks = tasks.filter((t) => t.examId === exam.id);
  const linkedDocs = documents.filter(
    (d) => d.examId === exam.id || exam.linkedDocIds.includes(d.id)
  );
  const linkedDecks = decks.filter((d) => d.examId === exam.id);

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim()) return;
    addExamChapter(exam.id, newChapterTitle, newChapterHours);
    setNewChapterTitle('');
  };

  return (
    <div className="max-w-[1160px] mx-auto px-6 py-7 space-y-7">
      {/* Back + Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <button
            onClick={() => navigate('exams')}
            className="inline-flex items-center gap-1.5 text-[13px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Exams
          </button>
          <button
            onClick={() => deleteExam(exam.id)}
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--ink-muted)] hover:text-rose-600 transition-colors px-2.5 py-1 rounded-lg hover:bg-[var(--bg-subtle)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete exam
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-[12.5px] text-[var(--ink-muted)] mb-1">
              {[subject ? `${subject.code} · ${subject.name}` : null, exam.difficulty, exam.location]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <h1 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {exam.name}
            </h1>
            <p className="text-[14px] text-[var(--ink-secondary)] mt-1 max-w-2xl">
              {exam.description}
            </p>
          </div>
          <div className="text-left md:text-right shrink-0">
            <p className="font-mono-tabular text-[14px] text-[var(--ink-primary)] font-medium">
              {formatLongDate(exam.date)} · {exam.time}
            </p>
            <p className="font-mono-tabular text-[18px] font-semibold text-[var(--accent-lavender)] mt-0.5">
              {getCountdownLabel(daysRemaining)}
            </p>
          </div>
        </div>
      </div>

      {/* OVERVIEW 4-Column Strip */}
      <section className="card-surface rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Exam countdown</p>
          <p className="font-mono-tabular text-[26px] font-semibold text-[var(--accent-lavender)] mt-1">
            {daysRemaining} <span className="text-[14px] font-normal text-[var(--ink-muted)]">days</span>
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Revision progress</p>
          <p className="font-mono-tabular text-[26px] font-semibold text-[var(--ink-primary)] mt-1">
            {progress.percent}%
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Total chapters</p>
          <p className="font-mono-tabular text-[26px] font-semibold text-[var(--ink-primary)] mt-1">
            {progress.total}
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Completed chapters</p>
          <p className="font-mono-tabular text-[26px] font-semibold text-[var(--ink-primary)] mt-1">
            {progress.completed} <span className="text-[13px] font-normal text-[var(--ink-muted)]">({progress.remaining} left)</span>
          </p>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chapters Checklist */}
        <section className="lg:col-span-7 card-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                Chapters & Syllabus Checklist
              </h2>
              <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
                Check off chapters and rate confidence to track readiness.
              </p>
            </div>
            <span className="font-mono-tabular text-[12.5px] text-[var(--ink-secondary)]">
              ~{progress.remainingHours}h remaining
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-lavender)] transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {exam.chapters.map((ch) => (
              <div
                key={ch.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    onClick={() => toggleExamChapter(exam.id, ch.id)}
                    aria-label={`Toggle ${ch.title}`}
                    className={`mt-0.5 w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                      ch.completed
                        ? 'bg-[var(--accent-lavender)] border-[var(--accent-lavender)] text-white'
                        : 'border-[var(--border-hairline)] hover:border-[var(--accent-lavender)]'
                    }`}
                  >
                    {ch.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-[13.5px] ${
                        ch.completed
                          ? 'line-through text-[var(--ink-muted)]'
                          : 'font-medium text-[var(--ink-primary)]'
                      }`}
                    >
                      {ch.title}
                    </p>
                    <p className="text-[11.5px] font-mono-tabular text-[var(--ink-muted)] mt-0.5">
                      Est. {ch.estimatedHours}h
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                  <div className="inline-flex rounded-md bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]">
                    {(['Low', 'Medium', 'High'] as ChapterConfidence[]).map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setChapterConfidence(exam.id, ch.id, lvl)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                          ch.confidence === lvl
                            ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => deleteExamChapter(exam.id, ch.id)}
                    aria-label="Remove chapter"
                    className="p-1.5 rounded-md text-[var(--ink-muted)] hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddChapter}
            className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={newChapterTitle}
              onChange={(e) => setNewChapterTitle(e.target.value)}
              placeholder="Add chapter or topic..."
              className="flex-1 min-w-[180px] h-9 px-3 rounded-lg bg-[var(--bg-subtle)] text-[13px] text-[var(--ink-primary)] focus:outline-none"
            />
            <input
              type="number"
              min={0.5}
              max={12}
              step={0.5}
              value={newChapterHours}
              onChange={(e) => setNewChapterHours(Number(e.target.value))}
              aria-label="Estimated hours"
              className="w-20 h-9 px-2.5 rounded-lg bg-[var(--bg-subtle)] text-[13px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add chapter
            </button>
          </form>
        </section>

        {/* Right Column: Study Notes, Revision Sessions, Linked Materials */}
        <div className="lg:col-span-5 space-y-6">
          {/* Exam Study Notes */}
          <section className="card-surface rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              Exam Strategy & Notes
            </h2>
            <textarea
              rows={4}
              value={exam.studyNotes}
              onChange={(e) => updateExamStudyNotes(exam.id, e.target.value)}
              placeholder="Record key formulas, professor hints, or weak spots to revisit..."
              className="w-full p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] leading-relaxed text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </section>

          {/* Scheduled Revision Sessions */}
          <section className="card-surface rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                Revision Sessions
              </h2>
              <button
                onClick={() => onOpenCreateTaskForExam(exam.id)}
                className="text-[12.5px] font-medium text-[var(--accent-lavender)] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Schedule
              </button>
            </div>

            {examTasks.length === 0 ? (
              <p className="text-[13px] text-[var(--ink-muted)] py-2">
                No revision blocks linked yet. Schedule a block to stay ahead.
              </p>
            ) : (
              <div className="space-y-2">
                {examTasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] flex items-start gap-2.5 hover:opacity-90"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        task.completed
                          ? 'bg-[var(--accent-lavender)] border-[var(--accent-lavender)] text-white'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-medium ${
                          task.completed
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-[11.5px] font-mono-tabular text-[var(--ink-muted)] mt-0.5">
                        {formatShortDate(task.date)} · {task.timeBlock}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Linked Documents & Flashcards */}
          <section className="card-surface rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              Linked Resources
            </h2>
            <div className="space-y-2">
              {linkedDocs.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => openDocument(doc.id)}
                  className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-85 flex items-center gap-2.5"
                >
                  <FileText className="w-4 h-4 text-[var(--accent-lavender)] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                      {doc.title}
                    </p>
                    <p className="text-[11.5px] text-[var(--ink-muted)]">
                      {doc.type} · {doc.lastOpenedAt}
                    </p>
                  </div>
                </button>
              ))}
              {linkedDecks.map((deck) => (
                <button
                  key={deck.id}
                  onClick={() => navigate('flashcards')}
                  className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-85 flex items-center gap-2.5"
                >
                  <Layers className="w-4 h-4 text-[var(--accent-blue)] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                      {deck.title}
                    </p>
                    <p className="text-[11.5px] text-[var(--ink-muted)]">
                      Flashcards · {deck.cards.length} cards
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
