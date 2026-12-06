import React, { useRef, useState } from 'react';
import { Camera, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useStudy } from '../context/StudyContext';
import { uploadMediaDataUrlToCloud } from '../services/storageService';
import { ThemeMode } from '../types/study';
import { ACCENT_PRESETS, processAvatarFile } from '../utils/studyHelpers';

export function SettingsView() {
  const { user, isAdmin, logout } = useAuth();
  const { settings, updateSettings, resetDemoData, exams, documents, tasks, books } = useStudy();
  const [savedNotice, setSavedNotice] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError('');
    try {
      const dataUrl = await processAvatarFile(file);
      let finalUrl = dataUrl;
      if (user) {
        try {
          const uploaded = await uploadMediaDataUrlToCloud(user.uid, 'avatar', dataUrl);
          finalUrl = uploaded.downloadUrl;
        } catch {
          // Graceful fallback to compressed data URL if Storage bucket is not yet active
        }
      }
      updateSettings({ avatarUrl: finalUrl });
      triggerSaved();
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to upload image.');
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ settings, exams, documents, tasks, books }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'studyspace-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const triggerSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="max-w-[820px] mx-auto px-6 py-7 space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
          Settings
        </h1>
        <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
          Personalize your academic profile, focus preferences, and workspace appearance.
        </p>
      </div>

      {/* Account & Session */}
      <section className="card-surface rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-[16px] font-semibold text-[var(--ink-primary)]">
              Private Account
            </h2>
            {isAdmin && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)] text-[11.5px] font-medium">
                <ShieldCheck className="w-3 h-3" />
                Admin
              </span>
            )}
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            Signed in as <span className="font-medium text-[var(--ink-primary)]">{user?.email || settings.email}</span>
          </p>
          <p className="text-[12px] text-[var(--ink-muted)]">
            Your workspace syncs securely across devices whenever you sign in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="h-9 px-3.5 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-primary)] hover:text-rose-600 hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Log out</span>
        </button>
      </section>

      {/* Profile */}
      <section className="card-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Change profile picture"
              className="relative group rounded-full focus:outline-none"
            >
              <UserAvatar name={settings.name} avatarUrl={settings.avatarUrl} size="lg" />
              <span className="absolute inset-0 rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </span>
            </button>
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                {settings.name || 'Student'}
              </h2>
              <p className="text-[13px] text-[var(--ink-muted)]">{settings.university}</p>
              {avatarError && (
                <p className="text-[12px] text-rose-600 mt-1">{avatarError}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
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
              className="h-9 px-3.5 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5 text-[var(--accent-lavender)]" />
              <span>{settings.avatarUrl ? 'Change photo' : 'Add photo'}</span>
            </button>
            {settings.avatarUrl && (
              <button
                type="button"
                onClick={() => {
                  updateSettings({ avatarUrl: '' });
                  setAvatarError('');
                  triggerSaved();
                }}
                aria-label="Remove profile picture"
                className="h-9 px-3 rounded-lg border border-[var(--border-hairline)] text-[13px] text-[var(--ink-secondary)] hover:text-rose-600 hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={settings.name}
              onChange={(e) => {
                updateSettings({ name: e.target.value });
                triggerSaved();
              }}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Account Email
            </label>
            <input
              type="email"
              value={user?.email || settings.email}
              readOnly
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-muted)] cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              University / School
            </label>
            <input
              type="text"
              value={settings.university}
              onChange={(e) => {
                updateSettings({ university: e.target.value });
                triggerSaved();
              }}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Current Term
            </label>
            <input
              type="text"
              value={settings.semester}
              onChange={(e) => {
                updateSettings({ semester: e.target.value });
                triggerSaved();
              }}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px]"
            />
          </div>
        </div>
      </section>

      {/* Appearance & Study Goals */}
      <section className="card-surface rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
          Appearance & Focus Defaults
        </h2>

        <div>
          <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-2">
            Workspace Surface Theme
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { id: 'warm', label: 'Warm Paper', desc: 'Soft off-white' },
                { id: 'crisp', label: 'Crisp White', desc: 'Cool neutral' },
                { id: 'dark', label: 'Dark Focus', desc: 'Low-glare slate' },
              ] as { id: ThemeMode; label: string; desc: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  updateSettings({ themeMode: t.id });
                  triggerSaved();
                }}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  settings.themeMode === t.id
                    ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)]/40'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                  {t.label}
                </p>
                <p className="text-[12px] text-[var(--ink-muted)] mt-0.5">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-2">
            Accent Color
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {ACCENT_PRESETS.map((preset) => {
              const active = (settings.accentColor || 'lavender') === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    updateSettings({ accentColor: preset.id });
                    triggerSaved();
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                    active
                      ? 'border-[var(--accent-lavender)] bg-[var(--accent-lavender-soft)]/45'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.swatch }}
                  />
                  <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Daily Study Goal (hours)
            </label>
            <input
              type="number"
              min={1}
              max={12}
              step={0.5}
              value={settings.dailyGoalHours}
              onChange={(e) => {
                updateSettings({ dailyGoalHours: Number(e.target.value) });
                triggerSaved();
              }}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] font-mono-tabular"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Default Focus Session (minutes)
            </label>
            <input
              type="number"
              min={15}
              max={90}
              step={5}
              value={settings.pomodoroMinutes}
              onChange={(e) => {
                updateSettings({ pomodoroMinutes: Number(e.target.value) });
                triggerSaved();
              }}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] font-mono-tabular"
            />
          </div>
        </div>
      </section>

      {/* Data */}
      <section className="card-surface rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[16px] font-semibold text-[var(--ink-primary)]">
            Workspace Data
          </h2>
          <p className="text-[13px] text-[var(--ink-muted)] mt-0.5">
            All changes save automatically to your private cloud account.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportJson}
            className="h-9 px-3.5 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Export JSON
          </button>
          <button
            onClick={resetDemoData}
            className="h-9 px-3.5 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            Clear all data
          </button>
        </div>
      </section>

      {savedNotice && (
        <p className="text-[12.5px] text-[var(--accent-lavender)] font-medium">
          Preferences saved.
        </p>
      )}
    </div>
  );
}

