import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { TODAY_ISO } from '../data/initialData';
import {
  formatShortDate,
  getDaysRemaining,
  getExamProgress,
} from '../utils/studyHelpers';

export function RevisionPlannerView() {
  const {
    exams,
    subjects,
    tasks,
    settings,
    addTask,
    toggleTask,
    logStudySession,
    openExamWorkspace,
  } = useStudy();

  const [selectedExamForTimer, setSelectedExamForTimer] = useState(
    exams[0]?.id ?? ''
  );
  const [durationMinutes, setDurationMinutes] = useState(settings.pomodoroMinutes || 45);
  const [secondsLeft, setSecondsLeft] = useState((settings.pomodoroMinutes || 45) * 60);
  const [running, setRunning] = useState(false);
  const [sessionSavedBanner, setSessionSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const targetExam = exams.find((e) => e.id === selectedExamForTimer);
          logStudySession(
            durationMinutes,
            targetExam ? `Focused on ${targetExam.name}` : 'Focus session'
          );
          setSessionSavedBanner(`Logged ${durationMinutes} min focus session.`);
          return durationMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, durationMinutes, selectedExamForTimer, exams, logStudySession]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  // Build intelligent priority recommendations
  const priorityQueue = exams
    .map((exam) => {
      const days = Math.max(1, getDaysRemaining(exam.date));
      const prog = getExamProgress(exam);
      const lowConfidenceCount = exam.chapters.filter(
        (c) => !c.completed && c.confidence === 'Low'
      ).length;
      const urgencyScore = (prog.remainingHours * (1 + lowConfidenceCount * 0.35)) / days;
      const nextChapter = exam.chapters.find((c) => !c.completed);
      return {
        exam,
        days,
        prog,
        urgencyScore,
        nextChapter,
      };
    })
    .filter((item) => item.prog.remaining > 0)
    .sort((a, b) => b.urgencyScore - a.urgencyScore);

  const handleScheduleBlock = (
    examId: string,
    subjectId: string,
    chapterTitle: string
  ) => {
    addTask({
      title: `Revise: ${chapterTitle}`,
      subjectId,
      examId,
      date: TODAY_ISO,
      timeBlock: '19:00 - 20:00',
      durationMin: 60,
      type: 'Revision',
    });
  };

  const handleQuickLog = () => {
    const targetExam = exams.find((e) => e.id === selectedExamForTimer);
    logStudySession(
      durationMinutes,
      targetExam ? `Completed ${durationMinutes}m block for ${targetExam.name}` : undefined
    );
    setSessionSavedBanner(`Logged ${durationMinutes} min session to Weekly Progress.`);
    setTimeout(() => setSessionSavedBanner(null), 4000);
  };

  const upcomingRevisionTasks = tasks
    .filter((t) => t.type === 'Revision' || t.type === 'Practice')
    .slice(0, 8);

  return (
    <div className="max-w-[1180px] mx-auto px-6 py-7 space-y-7">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
          Revision Planner
        </h1>
        <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
          Prioritize chapters by exam proximity and log focused revision blocks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Intelligent Priority Queue */}
        <section className="lg:col-span-7 card-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                Recommended Focus Queue
              </h2>
              <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
                Ranked by remaining hours, confidence gaps, and exam countdown.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {exams.length === 0 ? (
              <p className="py-8 text-center text-[14px] text-[var(--ink-muted)]">
                No exams added yet. Add an exam and its chapters to generate your revision queue.
              </p>
            ) : priorityQueue.length === 0 ? (
              <p className="py-8 text-center text-[14px] text-[var(--ink-muted)]">
                All exam chapters are marked complete.
              </p>
            ) : (
              priorityQueue.map(({ exam, days, prog, nextChapter }, idx) => {
                const sub = subjects.find((s) => s.id === exam.subjectId);
                const priorityLabel =
                  idx === 0 ? 'High priority' : idx === 1 ? 'Next up' : 'On track';
                return (
                  <div key={exam.id} className="py-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[12px] text-[var(--ink-muted)]">
                          <span className="font-medium text-[var(--accent-lavender)]">
                            {priorityLabel}
                          </span>
                          {sub && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{sub.code}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{days} days left</span>
                        </div>
                        <button
                          onClick={() => openExamWorkspace(exam.id)}
                          className="font-display text-[16px] font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-lavender)] text-left mt-0.5"
                        >
                          {exam.name}
                        </button>
                      </div>

                      <div className="text-right font-mono-tabular">
                        <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                          {prog.remaining} chapters left
                        </p>
                        <p className="text-[12px] text-[var(--ink-muted)]">
                          ~{prog.remainingHours}h needed
                        </p>
                      </div>
                    </div>

                    {nextChapter && (
                      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-subtle)]">
                        <div className="min-w-0">
                          <p className="text-[11.5px] text-[var(--ink-muted)]">
                            Recommended next chapter · {nextChapter.confidence} confidence
                          </p>
                          <p className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                            {nextChapter.title}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            handleScheduleBlock(exam.id, exam.subjectId, nextChapter.title)
                          }
                          className="h-8 px-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12.5px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent-lavender)] flex items-center gap-1 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add to Today
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Focus Session Timer + Planned Revision Queue */}
        <div className="lg:col-span-5 space-y-6">
          <section className="card-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                Focus Timer
              </h2>
              <div className="inline-flex gap-1 p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                {[25, 45, 60].map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setRunning(false);
                      setDurationMinutes(m);
                      setSecondsLeft(m * 60);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[12px] font-mono-tabular ${
                      durationMinutes === m
                        ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm font-medium'
                        : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[12px] text-[var(--ink-muted)] mb-1">
                Studying for
              </label>
              <select
                value={selectedExamForTimer}
                onChange={(e) => setSelectedExamForTimer(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)]"
              >
                <option value="">General study session</option>
                {exams.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="py-5 text-center rounded-xl bg-[var(--bg-subtle)]">
              <p className="font-mono-tabular text-[44px] font-semibold tracking-tight text-[var(--ink-primary)] leading-none">
                {mins}:{secs}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button
                  onClick={() => setRunning((r) => !r)}
                  className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:opacity-95"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {running ? 'Pause' : 'Start focus'}
                </button>
                <button
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(durationMinutes * 60);
                  }}
                  aria-label="Reset timer"
                  className="h-9 w-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[12px] text-[var(--ink-muted)]">
                Finished early or studied offline?
              </span>
              <button
                onClick={handleQuickLog}
                className="text-[12.5px] font-medium text-[var(--accent-lavender)] hover:underline"
              >
                Log {durationMinutes}m session
              </button>
            </div>

            {sessionSavedBanner && (
              <p className="text-[12.5px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-lg">
                {sessionSavedBanner}
              </p>
            )}
          </section>

          <section className="card-surface rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
              Scheduled Revision Queue
            </h2>
            {upcomingRevisionTasks.length === 0 ? (
              <p className="text-[13px] text-[var(--ink-muted)] py-2">
                No revision sessions scheduled yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {upcomingRevisionTasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className="w-full py-2.5 flex items-start gap-2.5 text-left"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        task.completed
                          ? 'bg-[var(--accent-lavender)] border-[var(--accent-lavender)] text-white'
                          : 'border-[var(--border-hairline)]'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[13px] ${
                          task.completed
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)] font-medium'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-[11.5px] font-mono-tabular text-[var(--ink-muted)]">
                        {formatShortDate(task.date)} · {task.timeBlock}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
