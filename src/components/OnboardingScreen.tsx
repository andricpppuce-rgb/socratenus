import React, { useRef, useState } from 'react';
import { ArrowRight, Camera } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { processAvatarFile } from '../utils/studyHelpers';
import { UserAvatar } from './UserAvatar';

export function OnboardingScreen() {
  const { completeOnboarding } = useStudy();
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [university, setUniversity] = useState('');
  const [semester, setSemester] = useState('');
  const [dailyGoalHours, setDailyGoalHours] = useState(2);
  const [targetExamLabel, setTargetExamLabel] = useState('');
  const [targetExamDate, setTargetExamDate] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError('');
    try {
      const dataUrl = await processAvatarFile(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to upload image.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !university.trim()) return;
    completeOnboarding({
      name,
      avatarUrl,
      university,
      semester,
      dailyGoalHours,
      targetExamLabel,
      targetExamDate,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
      <div className="w-full max-w-[520px] card-surface rounded-2xl p-7 sm:p-9 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-lavender)] text-white flex items-center justify-center font-display font-bold text-[15px]">
              S
            </div>
            <span className="font-display font-semibold text-[16px] tracking-tight text-[var(--ink-primary)]">
              STUDYSPACE
            </span>
          </div>

          <div>
            <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
              Welcome to your study space.
            </h1>
            <p className="text-[14px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
              Enter your details before getting started. Your workspace begins completely blank so you can organize everything your way.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4 pb-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Add profile picture"
              className="relative group rounded-full focus:outline-none shrink-0"
            >
              <UserAvatar name={name || 'S'} avatarUrl={avatarUrl} size="lg" />
              <span className="absolute inset-0 rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </span>
            </button>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[13px] font-medium text-[var(--accent-lavender)] hover:underline"
                >
                  {avatarUrl ? 'Change profile photo' : 'Add profile photo'}
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="text-[12px] text-[var(--ink-muted)] hover:text-rose-600"
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[12px] text-[var(--ink-muted)]">
                Optional · You can also change this anytime in Settings.
              </p>
              {avatarError && (
                <p className="text-[12px] text-rose-600">{avatarError}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Your Name
            </label>
            <input
              required
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="w-full h-10 px-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              School / University
            </label>
            <input
              required
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="Enter your school or university"
              className="w-full h-10 px-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Term or Grade Level
              </label>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="Optional (e.g., Year 12, Fall)"
                className="w-full h-10 px-3.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Daily Study Goal
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setDailyGoalHours(h)}
                    className={`h-10 rounded-lg text-[13px] font-mono-tabular font-medium border transition-colors ${
                      dailyGoalHours === h
                        ? 'bg-[var(--accent-lavender-soft)] border-[var(--accent-lavender)] text-[var(--accent-lavender)]'
                        : 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-3">
            <p className="text-[12px] text-[var(--ink-muted)]">
              Optional: Set a target exam period for your countdown ring
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={targetExamLabel}
                onChange={(e) => setTargetExamLabel(e.target.value)}
                placeholder="Exam series name (optional)"
                className="h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
              <input
                type="date"
                value={targetExamDate}
                onChange={(e) => setTargetExamDate(e.target.value)}
                aria-label="Target exam date"
                className="h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[var(--accent-lavender)] text-white text-[14px] font-medium hover:opacity-95 transition-opacity flex items-center justify-center gap-2 mt-2"
          >
            <span>Enter my workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
