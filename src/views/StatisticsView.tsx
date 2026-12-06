import React from 'react';
import { useStudy } from '../context/StudyContext';
import { getExamProgress, getSubjectBarColor } from '../utils/studyHelpers';

export function StatisticsView() {
  const { weeklyProgress, exams, subjects, tasks, decks, settings } = useStudy();

  const totalHours = weeklyProgress.reduce((acc, p) => acc + p.hours, 0);
  const totalSessions = weeklyProgress.reduce((acc, p) => acc + p.sessions, 0);
  const completedTasks = tasks.filter((t) => t.completed).length;

  const totalChapters = exams.reduce((acc, e) => acc + e.chapters.length, 0);
  const completedChapters = exams.reduce(
    (acc, e) => acc + e.chapters.filter((c) => c.completed).length,
    0
  );
  const overallExamReady = totalChapters
    ? Math.round((completedChapters / totalChapters) * 100)
    : 0;

  const totalCards = decks.reduce((acc, d) => acc + d.cards.length, 0);
  const masteredCards = decks.reduce(
    (acc, d) => acc + d.cards.filter((c) => c.mastery === 'Mastered').length,
    0
  );

  const maxHours = Math.max(...weeklyProgress.map((p) => p.hours), 6);

  return (
    <div className="max-w-[1180px] mx-auto px-6 py-7 space-y-7">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
          Study Statistics
        </h1>
        <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
          Weekly focus volume, chapter completion, and subject readiness.
        </p>
      </div>

      {/* KPI Strip */}
      <section className="card-surface rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Hours studied (7d)</p>
          <p className="font-mono-tabular text-[28px] font-semibold text-[var(--ink-primary)] mt-1">
            {totalHours.toFixed(1)}h
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-0.5">
            {totalSessions} focus sessions
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Overall exam readiness</p>
          <p className="font-mono-tabular text-[28px] font-semibold text-[var(--accent-lavender)] mt-1">
            {overallExamReady}%
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-0.5">
            {completedChapters} of {totalChapters} chapters
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Study streak</p>
          <p className="font-mono-tabular text-[28px] font-semibold text-[var(--ink-primary)] mt-1">
            {settings.studyStreakDays} days
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-0.5">
            Goal {settings.dailyGoalHours}h / day
          </p>
        </div>
        <div className="p-5">
          <p className="text-[12px] text-[var(--ink-muted)]">Flashcards mastered</p>
          <p className="font-mono-tabular text-[28px] font-semibold text-[var(--ink-primary)] mt-1">
            {masteredCards}/{totalCards}
          </p>
          <p className="text-[12px] text-[var(--ink-secondary)] mt-0.5">
            {completedTasks}/{tasks.length} tasks done
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Study Hours Chart */}
        <section className="lg:col-span-7 card-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              Daily Focus Hours
            </h2>
            <span className="text-[12px] font-mono-tabular text-[var(--ink-muted)]">
              Daily goal: {settings.dailyGoalHours}h
            </span>
          </div>

          <div className="h-56 flex items-end gap-4 pt-6">
            {weeklyProgress.map((p) => {
              const pct = Math.max(8, Math.round((p.hours / maxHours) * 100));
              return (
                <div key={p.day} className="flex-1 h-full flex flex-col items-center justify-end gap-2">
                  <span className="text-[11.5px] font-mono-tabular text-[var(--ink-secondary)]">
                    {p.hours}h
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-lg bg-[var(--accent-lavender)]/80 hover:bg-[var(--accent-lavender)] transition-colors"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[12px] font-mono-tabular text-[var(--ink-muted)]">
                    {p.day}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Exam Readiness Breakdown */}
        <section className="lg:col-span-5 card-surface rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
            Exam Readiness Breakdown
          </h2>
          {exams.length === 0 ? (
            <p className="text-[13.5px] text-[var(--ink-muted)] py-4">
              Add your exams and chapters to track readiness here.
            </p>
          ) : (
            <div className="space-y-4">
              {exams.map((exam) => {
                const sub = subjects.find((s) => s.id === exam.subjectId);
                const prog = getExamProgress(exam);
                return (
                  <div key={exam.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-[var(--ink-primary)] truncate pr-2">
                        {exam.name}
                      </span>
                      <span className="font-mono-tabular text-[var(--ink-secondary)] shrink-0">
                        {prog.percent}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          sub ? getSubjectBarColor(sub.accent) : 'bg-[var(--accent-lavender)]'
                        }`}
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
