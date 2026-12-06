import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  Clock,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { CircularProgressRing } from '../components/CircularProgressRing';
import { useAuth } from '../context/AuthContext';
import { useStudy } from '../context/StudyContext';
import { TODAY_ISO } from '../data/initialData';
import { uploadMediaDataUrlToCloud } from '../services/storageService';
import {
  COVER_PRESETS,
  formatLongDate,
  formatShortDate,
  getCountdownLabel,
  getDaysRemaining,
  getExamProgress,
  getSubjectBarColor,
  getSubjectTextColor,
  processCoverFile,
} from '../utils/studyHelpers';

interface HomeViewProps {
  onOpenCreateExam: () => void;
  onOpenCreateTask: () => void;
  onOpenCreateDocument: (mode?: 'note' | 'upload') => void;
}

type HomeTab = 'overview' | 'schedule' | 'insights';

export function HomeView({
  onOpenCreateExam,
  onOpenCreateTask,
  onOpenCreateDocument,
}: HomeViewProps) {
  const { user } = useAuth();
  const {
    settings,
    exams,
    subjects,
    tasks,
    documents,
    weeklyProgress,
    toggleTask,
    addTask,
    updateSettings,
    openExamWorkspace,
    openDocument,
    navigate,
  } = useStudy();

  const [activeTab, setActiveTab] = useState<HomeTab>('overview');
  const [inlineTaskTitle, setInlineTaskTitle] = useState('');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [editingCountdown, setEditingCountdown] = useState(false);
  const [countdownLabelInput, setCountdownLabelInput] = useState(
    settings.targetExamLabel ?? ''
  );
  const [countdownDateInput, setCountdownDateInput] = useState(
    settings.targetExamDate ?? ''
  );
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [coverError, setCoverError] = useState('');
  const [taglineInput, setTaglineInput] = useState(settings.homeTagline ?? '');
  const coverInputRef = useRef<HTMLInputElement>(null);

  const sortedExams = [...exams]
    .filter((e) => getDaysRemaining(e.date) >= 0)
    .sort((a, b) => getDaysRemaining(a.date) - getDaysRemaining(b.date));

  const featuredExam = sortedExams[0];
  const secondaryExams = sortedExams.slice(1, 5);

  const todaysTasks = tasks.filter((t) => t.date === TODAY_ISO);
  const completedToday = todaysTasks.filter((t) => t.completed).length;

  const todayPoint = weeklyProgress[weeklyProgress.length - 1];
  const todayMinutes = Math.round((todayPoint?.hours ?? 0) * 60);
  const goalMinutes = Math.max(30, Math.round((settings.dailyGoalHours || 2) * 60));
  const dailyGoalPercent = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  // Determine countdown card source: explicit targetExamDate from settings/onboarding, or earliest exam
  const countdownDate = settings.targetExamDate || featuredExam?.date || '';
  const countdownLabel =
    settings.targetExamLabel ||
    (settings.targetExamDate ? 'Target Exam' : featuredExam?.name || 'No date set');
  const countdownDays = countdownDate ? getDaysRemaining(countdownDate) : null;
  const countdownRingPercent =
    countdownDays !== null ? Math.max(8, Math.min(100, Math.round(100 - Math.min(90, countdownDays) * 0.8))) : 0;

  const recentDocs = documents.slice(0, 4);
  const maxHours = Math.max(...weeklyProgress.map((p) => p.hours), 4);
  const totalWeekHours = weeklyProgress.reduce((acc, p) => acc + p.hours, 0);
  const totalWeekSessions = weeklyProgress.reduce((acc, p) => acc + p.sessions, 0);

  const firstName = settings.name.trim().split(' ')[0] || 'there';

  // Mini December 2026 calendar grid
  const decDays = Array.from({ length: 31 }, (_, i) => i + 1);
  const leadingBlanks = 2; // Dec 1, 2026 is Tuesday

  const handleQuickInlineTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineTaskTitle.trim()) return;
    addTask({
      title: inlineTaskTitle.trim(),
      subjectId: subjects[0]?.id ?? '',
      date: TODAY_ISO,
      timeBlock: '09:00 - 10:00',
      durationMin: 60,
      type: 'Revision',
    });
    setInlineTaskTitle('');
  };

  const handleSaveCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      targetExamLabel: countdownLabelInput.trim(),
      targetExamDate: countdownDateInput,
    });
    setEditingCountdown(false);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverError('');
    try {
      const dataUrl = await processCoverFile(file);
      let finalUrl = dataUrl;
      if (user) {
        try {
          const uploaded = await uploadMediaDataUrlToCloud(user.uid, 'cover', dataUrl);
          finalUrl = uploaded.downloadUrl;
        } catch {
          // Graceful fallback to compressed data URL if Storage bucket is not yet active
        }
      }
      updateSettings({ homeCoverUrl: finalUrl });
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Unable to upload cover.');
    }
  };

  const coverValue = settings.homeCoverUrl || '';
  const isGradientCover = coverValue.startsWith('linear-gradient(');
  const coverPos = settings.homeCoverPosition || 'center';
  const coverObjectClass =
    coverPos === 'top'
      ? 'object-top'
      : coverPos === 'bottom'
        ? 'object-bottom'
        : 'object-center';

  const cycleCoverPosition = () => {
    const order: ('top' | 'center' | 'bottom')[] = ['top', 'center', 'bottom'];
    const next = order[(order.indexOf(coverPos) + 1) % order.length];
    updateSettings({ homeCoverPosition: next });
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-7 space-y-6">
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        onChange={handleCoverUpload}
        className="hidden"
      />

      {/* Optional Landscape Cover Banner */}
      {coverValue && (
        <section className="relative w-full h-40 sm:h-52 rounded-2xl overflow-hidden border border-[var(--border-hairline)] group">
          {isGradientCover ? (
            <div className="w-full h-full" style={{ background: coverValue }} />
          ) : (
            <img
              src={coverValue}
              alt="Workspace cover"
              className={`w-full h-full object-cover ${coverObjectClass}`}
            />
          )}

          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => {
                setTaglineInput(settings.homeTagline ?? '');
                setCoverError('');
                setCoverModalOpen(true);
              }}
              className="h-8 px-3 rounded-lg bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-hairline)] text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors inline-flex items-center gap-1.5 shadow-sm"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-lavender)]" />
              Change cover
            </button>
            {!isGradientCover && (
              <button
                type="button"
                onClick={cycleCoverPosition}
                title={`Framing: ${coverPos}`}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-hairline)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors shadow-sm capitalize"
              >
                {coverPos}
              </button>
            )}
            <button
              type="button"
              onClick={() => updateSettings({ homeCoverUrl: '' })}
              aria-label="Remove cover"
              title="Remove cover"
              className="h-8 w-8 rounded-lg bg-[var(--bg-surface)]/90 backdrop-blur-sm border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-rose-600 hover:bg-[var(--bg-surface)] transition-colors inline-flex items-center justify-center shadow-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Greeting + Quick Actions */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          {!coverValue && (
            <button
              type="button"
              onClick={() => {
                setTaglineInput(settings.homeTagline ?? '');
                setCoverError('');
                setCoverModalOpen(true);
              }}
              className="mb-2 inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Add cover / template</span>
            </button>
          )}
          <p className="text-[12.5px] text-[var(--ink-muted)] mb-1">
            {[
              'Tuesday, December 1, 2026',
              settings.university || null,
              settings.semester || null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <h1 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-tight text-[var(--ink-primary)] leading-tight">
            Hello, {firstName}.
          </h1>
          <p className="text-[14.5px] text-[var(--ink-secondary)] mt-0.5">
            {settings.homeTagline?.trim() || 'Let’s make today productive.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenCreateExam}
            className="h-9 px-3.5 rounded-lg card-surface text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <GraduationCap className="w-4 h-4 text-[var(--accent-lavender)]" />
            Add an exam
          </button>
          <button
            onClick={() => onOpenCreateDocument('upload')}
            className="h-9 px-3.5 rounded-lg card-surface text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-[var(--accent-blue)]" />
            Upload document
          </button>
          <button
            onClick={() => onOpenCreateDocument('note')}
            className="h-9 px-3.5 rounded-lg card-surface text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileText className="w-4 h-4 text-[var(--ink-secondary)]" />
            Create a note
          </button>
          <button
            onClick={onOpenCreateTask}
            className="h-9 px-3.5 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95 transition-opacity flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add a task
          </button>
        </div>
      </section>

      {/* Clean Section Tabs + Quick Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-6 text-[13.5px]">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'schedule', label: 'Schedule' },
              { id: 'insights', label: 'Insights' },
            ] as { id: HomeTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 -mb-[13px] border-b-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-[var(--accent-lavender)] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-[var(--ink-muted)]">
          <button
            onClick={() => navigate('exams')}
            className="hover:text-[var(--ink-primary)] transition-colors inline-flex items-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[var(--accent-lavender)]" />
            <span>{exams.length} exams</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            onClick={() => navigate('subjects')}
            className="hover:text-[var(--ink-primary)] transition-colors inline-flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
            <span>{subjects.length} subjects</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            onClick={() => navigate('documents')}
            className="hover:text-[var(--ink-primary)] transition-colors inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
            <span>{documents.length} documents</span>
          </button>
        </div>
      </div>

      {/* Top Row: Left Focus Hero with Circular Ring + Right Countdown Ring + Streak/Study Today */}
      {activeTab === 'overview' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Hero Focus Card with Round Progress Ring */}
          <div className="lg:col-span-8 card-surface rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-muted)]">
                <span className="font-medium text-[var(--accent-lavender)]">
                  {featuredExam ? 'Next up' : 'Daily focus'}
                </span>
                {featuredExam && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{formatLongDate(featuredExam.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {getCountdownLabel(getDaysRemaining(featuredExam.date))}
                    </span>
                  </>
                )}
              </div>

              <h2 className="font-display text-[24px] sm:text-[28px] font-semibold tracking-tight text-[var(--ink-primary)] leading-snug">
                {featuredExam ? featuredExam.name : 'Ready for today’s study session'}
              </h2>

              <p className="text-[14px] text-[var(--ink-secondary)] max-w-xl leading-relaxed">
                {featuredExam
                  ? `${getExamProgress(featuredExam).completed} of ${
                      getExamProgress(featuredExam).total
                    } chapters completed · ${
                      getExamProgress(featuredExam).remaining
                    } chapters remaining.`
                  : 'Start a focus session or add your first exam and daily study tasks to track your progress.'}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                {featuredExam ? (
                  <button
                    onClick={() => openExamWorkspace(featuredExam.id)}
                    className="h-10 px-4 rounded-xl bg-[var(--accent-lavender)] text-white text-[13.5px] font-medium hover:opacity-95 transition-opacity inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>Open exam workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('revision-planner')}
                    className="h-10 px-4 rounded-xl bg-[var(--accent-lavender)] text-white text-[13.5px] font-medium hover:opacity-95 transition-opacity inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <span>Start session</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={onOpenCreateTask}
                  className="h-10 px-4 rounded-xl border border-[var(--border-hairline)] text-[13.5px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
                >
                  Plan your day
                </button>
              </div>
            </div>

            {/* Large Circular Progress Ring */}
            <div className="self-center sm:self-auto shrink-0">
              <CircularProgressRing
                percent={
                  featuredExam && getExamProgress(featuredExam).total > 0
                    ? getExamProgress(featuredExam).percent
                    : dailyGoalPercent
                }
                size={124}
                strokeWidth={9}
                progressColor="var(--accent-lavender)"
              >
                <span className="font-mono-tabular text-[22px] font-semibold text-[var(--ink-primary)] leading-none">
                  {featuredExam && getExamProgress(featuredExam).total > 0
                    ? getExamProgress(featuredExam).percent
                    : dailyGoalPercent}
                  %
                </span>
                <span className="text-[10.5px] text-[var(--ink-muted)] mt-1 tracking-wide">
                  {featuredExam && getExamProgress(featuredExam).total > 0
                    ? 'CHAPTERS'
                    : 'DAILY GOAL'}
                </span>
              </CircularProgressRing>
            </div>
          </div>

          {/* Right Stack: Exam Countdown Ring + Streak & Study Today */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Exam Countdown Card with Round Icon Ring */}
            <div className="card-surface rounded-2xl p-5 flex-1 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-[var(--ink-muted)] tracking-wide">
                    EXAM COUNTDOWN
                  </p>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="font-mono-tabular text-[30px] font-semibold text-[var(--ink-primary)] leading-none">
                      {countdownDays !== null ? countdownDays : '—'}
                    </span>
                    {countdownDays !== null && (
                      <span className="text-[13px] text-[var(--ink-muted)]">days</span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] truncate mt-1">
                    {countdownLabel}
                  </p>
                </div>

                <CircularProgressRing
                  percent={countdownRingPercent}
                  size={74}
                  strokeWidth={6}
                  progressColor="var(--accent-blue)"
                >
                  <CalendarIcon className="w-5 h-5 text-[var(--accent-blue)]" />
                </CircularProgressRing>
              </div>

              {!editingCountdown ? (
                <div>
                  <button
                    onClick={() => {
                      setCountdownLabelInput(settings.targetExamLabel ?? '');
                      setCountdownDateInput(settings.targetExamDate ?? '');
                      setEditingCountdown(true);
                    }}
                    className="h-8 px-3 rounded-lg border border-[var(--border-hairline)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5"
                  >
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {countdownDate ? 'Change date' : 'Set exam date'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveCountdown} className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                  <input
                    type="text"
                    value={countdownLabelInput}
                    onChange={(e) => setCountdownLabelInput(e.target.value)}
                    placeholder="Exam or term label"
                    className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[12.5px]"
                  />
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={countdownDateInput}
                      onChange={(e) => setCountdownDateInput(e.target.value)}
                      className="flex-1 h-8 px-2 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[12px] font-mono-tabular"
                    />
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-lg bg-[var(--accent-lavender)] text-white text-[12px] font-medium"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCountdown(false)}
                      className="h-8 px-2 text-[12px] text-[var(--ink-muted)]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Streak + Study Today Pair */}
            <div className="grid grid-cols-2 gap-4">
              <div className="card-surface rounded-2xl p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                  <Zap className="w-3.5 h-3.5 text-[var(--accent-lavender)]" />
                  <span>STREAK</span>
                </div>
                <p className="font-mono-tabular text-[22px] font-semibold text-[var(--ink-primary)] mt-2 leading-none">
                  {settings.studyStreakDays}{' '}
                  <span className="text-[13px] font-normal text-[var(--ink-secondary)]">
                    {settings.studyStreakDays === 1 ? 'Day' : 'Days'}
                  </span>
                </p>
              </div>

              <div className="card-surface rounded-2xl p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                  <span>STUDY TODAY</span>
                </div>
                <p className="font-mono-tabular text-[22px] font-semibold text-[var(--ink-primary)] mt-2 leading-none">
                  {todayMinutes}{' '}
                  <span className="text-[13px] font-normal text-[var(--ink-secondary)]">min</span>
                </p>
                <p className="text-[11.5px] text-[var(--ink-muted)] mt-1 font-mono-tabular">
                  of {settings.dailyGoalHours}h goal
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Lower Two-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        {(activeTab === 'overview' || activeTab === 'schedule') && (
          <div className={`${activeTab === 'schedule' ? 'lg:col-span-12' : 'lg:col-span-7'} space-y-6`}>
            {/* Today's Plan */}
            <section className="card-surface rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                    Today’s Plan
                  </h3>
                  <p className="text-[12.5px] text-[var(--ink-muted)] font-mono-tabular mt-0.5">
                    {completedToday} of {todaysTasks.length} completed · December 1
                  </p>
                </div>
                <button
                  onClick={() => navigate('calendar')}
                  className="text-[12.5px] font-medium text-[var(--accent-lavender)] hover:underline whitespace-nowrap"
                >
                  Full schedule
                </button>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {todaysTasks.length === 0 ? (
                  <p className="py-5 text-center text-[13.5px] text-[var(--ink-muted)]">
                    No tasks scheduled for today yet. Add one below.
                  </p>
                ) : (
                  todaysTasks.map((task) => {
                    const sub = subjects.find((s) => s.id === task.subjectId);
                    return (
                      <div key={task.id} className="py-3 flex items-start gap-3">
                        <button
                          onClick={() => toggleTask(task.id)}
                          aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                          className={`mt-0.5 w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                            task.completed
                              ? 'bg-[var(--accent-lavender)] border-[var(--accent-lavender)] text-white'
                              : 'border-[var(--border-hairline)] hover:border-[var(--accent-lavender)]'
                          }`}
                        >
                          {task.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-[14px] leading-snug ${
                              task.completed
                                ? 'line-through text-[var(--ink-muted)]'
                                : 'text-[var(--ink-primary)] font-medium'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-muted)] mt-1">
                            {sub && (
                              <>
                                <span className={getSubjectTextColor(sub.accent)}>{sub.code}</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span className="font-mono-tabular">{task.timeBlock}</span>
                            <span aria-hidden="true">·</span>
                            <span>{task.type}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleQuickInlineTask}
                className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex gap-2"
              >
                <input
                  type="text"
                  value={inlineTaskTitle}
                  onChange={(e) => setInlineTaskTitle(e.target.value)}
                  placeholder="Write a task for today..."
                  className="flex-1 h-9 px-3 rounded-lg bg-[var(--bg-subtle)] text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-lavender)]"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
                >
                  Add
                </button>
              </form>
            </section>

            {/* Embedded Calendar Preview Card */}
            <section className="card-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                    Calendar
                  </h3>
                  <p className="text-[12.5px] text-[var(--ink-muted)]">December 2026</p>
                </div>
                <button
                  onClick={() => navigate('calendar')}
                  className="h-8 px-3 rounded-lg bg-[var(--ink-primary)] text-[var(--bg-surface)] text-[12px] font-medium inline-flex items-center gap-1 hover:opacity-90"
                >
                  <span>Full calendar</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--ink-muted)]">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                  <div key={d} className="py-1 font-medium">
                    {d}
                  </div>
                ))}
                {Array.from({ length: leadingBlanks }).map((_, i) => (
                  <div key={`b-${i}`} className="h-12 rounded-lg bg-[var(--bg-subtle)]/30" />
                ))}
                {decDays.slice(0, 19).map((day) => {
                  const iso = `2026-12-${String(day).padStart(2, '0')}`;
                  const dayExams = exams.filter((e) => e.date === iso);
                  const dayTasks = tasks.filter((t) => t.date === iso);
                  const isToday = iso === TODAY_ISO;
                  return (
                    <button
                      key={day}
                      onClick={() => navigate('calendar')}
                      className={`h-12 rounded-lg border p-1 text-left flex flex-col justify-between transition-colors ${
                        isToday
                          ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)]/35'
                          : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-mono-tabular ${
                          isToday
                            ? 'font-semibold text-[var(--accent-lavender)]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {day}
                      </span>
                      <div className="flex gap-1">
                        {dayExams.length > 0 && (
                          <span className="h-1.5 flex-1 rounded-full bg-[var(--accent-lavender)]" />
                        )}
                        {dayTasks.length > 0 && (
                          <span className="h-1.5 flex-1 rounded-full bg-[var(--accent-blue)]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* Right Column */}
        {(activeTab === 'overview' || activeTab === 'insights') && (
          <div className={`${activeTab === 'insights' ? 'lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-6' : 'lg:col-span-5 space-y-6'}`}>
            {/* Bookmarks / Documents */}
            <section className="card-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                  Bookmarks & Notes
                </h3>
                <button
                  onClick={() => onOpenCreateDocument('note')}
                  aria-label="Create note"
                  className="w-7 h-7 rounded-lg border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {recentDocs.length === 0 ? (
                <p className="text-[13px] text-[var(--ink-muted)] py-3">
                  Your notes and bookmarked documents will appear here.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentDocs.map((doc) => {
                    const sub = subjects.find((s) => s.id === doc.subjectId);
                    return (
                      <button
                        key={doc.id}
                        onClick={() => openDocument(doc.id)}
                        className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-85 transition-opacity flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[var(--accent-lavender)] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                              {doc.title}
                            </p>
                            <p className="text-[11.5px] text-[var(--ink-muted)]">
                              {sub ? `${sub.code} · ` : ''}
                              {doc.lastOpenedAt}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Weekly Progress Chart */}
            <section className="card-surface rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                    Weekly Progress
                  </h3>
                  <p className="text-[12.5px] text-[var(--ink-muted)] font-mono-tabular mt-0.5">
                    {totalWeekHours.toFixed(1)} hrs · {totalWeekSessions} completed sessions
                  </p>
                </div>
                <button
                  onClick={() => navigate('statistics')}
                  className="text-[12.5px] font-medium text-[var(--accent-lavender)] hover:underline whitespace-nowrap"
                >
                  Details
                </button>
              </div>

              <div className="h-40 flex items-end justify-between gap-2.5 pt-4">
                {weeklyProgress.map((point) => {
                  const heightPct =
                    point.hours > 0
                      ? Math.max(10, Math.round((point.hours / maxHours) * 100))
                      : 4;
                  const isToday = point.date === TODAY_ISO;
                  const isHovered = hoveredDay === point.day;
                  return (
                    <div
                      key={point.day}
                      onMouseEnter={() => setHoveredDay(point.day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className="flex-1 flex flex-col items-center gap-2 h-full justify-end relative"
                    >
                      {isHovered && (
                        <div className="absolute -top-3 px-2 py-0.5 rounded bg-[var(--ink-primary)] text-[var(--bg-surface)] text-[11px] font-mono-tabular whitespace-nowrap pointer-events-none">
                          {point.hours}h · {point.sessions}s
                        </div>
                      )}
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-md transition-all duration-200 ${
                            point.hours === 0
                              ? 'bg-[var(--border-hairline)]'
                              : isToday
                                ? 'bg-[var(--accent-lavender)]'
                                : 'bg-[var(--accent-blue)]/45 hover:bg-[var(--accent-blue)]/75'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11.5px] font-mono-tabular ${
                          isToday
                            ? 'font-semibold text-[var(--accent-lavender)]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {point.day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Secondary Upcoming Exams */}
            {secondaryExams.length > 0 && (
              <section className="card-surface rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                    More Upcoming Exams
                  </h3>
                  <button
                    onClick={() => navigate('exams')}
                    className="text-[12.5px] font-medium text-[var(--accent-lavender)] hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="space-y-2.5">
                  {secondaryExams.map((exam) => {
                    const sub = subjects.find((s) => s.id === exam.subjectId);
                    const days = getDaysRemaining(exam.date);
                    const prog = getExamProgress(exam);
                    return (
                      <button
                        key={exam.id}
                        onClick={() => openExamWorkspace(exam.id)}
                        className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-90 transition-opacity"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                            {exam.name}
                          </span>
                          <span className="font-mono-tabular text-[12px] font-semibold text-[var(--accent-blue)] shrink-0">
                            {getCountdownLabel(days)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-2.5">
                          <div className="flex-1 h-1.5 rounded-full bg-[var(--border-hairline)] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                sub ? getSubjectBarColor(sub.accent) : 'bg-[var(--accent-lavender)]'
                              }`}
                              style={{ width: `${prog.percent}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono-tabular text-[var(--ink-muted)]">
                            {formatShortDate(exam.date)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Customize Home Cover & Template Modal */}
      {coverModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg card-surface rounded-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                Customize home template
              </h2>
              <button
                type="button"
                onClick={() => setCoverModalOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Upload Landscape Photo */}
              <div className="space-y-2">
                <p className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
                  Upload landscape picture
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="h-9 px-3.5 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:opacity-95"
                  >
                    <Upload className="w-4 h-4" />
                    Choose image
                  </button>
                  {coverValue && (
                    <button
                      type="button"
                      onClick={() => updateSettings({ homeCoverUrl: '' })}
                      className="h-9 px-3.5 rounded-lg border border-[var(--border-hairline)] text-[13px] text-[var(--ink-secondary)] hover:text-rose-600 hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove cover
                    </button>
                  )}
                </div>
                {coverError && (
                  <p className="text-[12px] text-rose-600">{coverError}</p>
                )}
              </div>

              {/* Preset Templates */}
              <div className="space-y-2">
                <p className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
                  Or choose a template vibe
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {COVER_PRESETS.map((preset) => {
                    const isSelected = coverValue === preset.value;
                    const isGrad = preset.value.startsWith('linear-gradient(');
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updateSettings({ homeCoverUrl: preset.value })}
                        className={`rounded-xl overflow-hidden border text-left transition-all ${
                          isSelected
                            ? 'border-[var(--accent-lavender)] ring-2 ring-[var(--accent-lavender)]/30'
                            : 'border-[var(--border-hairline)] hover:opacity-90'
                        }`}
                      >
                        <div className="h-14 w-full">
                          {isGrad ? (
                            <div
                              className="w-full h-full"
                              style={{ background: preset.value }}
                            />
                          ) : (
                            <img
                              src={preset.value}
                              alt={preset.label}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="px-2.5 py-1.5 bg-[var(--bg-surface)] text-[12px] font-medium text-[var(--ink-primary)] truncate">
                          {preset.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Image Framing when photo selected */}
              {coverValue && !isGradientCover && (
                <div className="space-y-2">
                  <p className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    Image position
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['top', 'center', 'bottom'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => updateSettings({ homeCoverPosition: pos })}
                        className={`h-8 rounded-lg border text-[12.5px] font-medium capitalize transition-colors ${
                          coverPos === pos
                            ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]'
                            : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Custom Vibe Line */}
              <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
                <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                  Greeting subtitle (optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={taglineInput}
                    onChange={(e) => setTaglineInput(e.target.value)}
                    placeholder="Let’s make today productive."
                    className="flex-1 h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({ homeTagline: taglineInput.trim() });
                      setCoverModalOpen(false);
                    }}
                    className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
