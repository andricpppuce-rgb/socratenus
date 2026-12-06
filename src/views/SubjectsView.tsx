import React, { useState } from 'react';
import { BookOpen, FileText, GraduationCap, Plus } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { SubjectAccent } from '../types/study';
import {
  getDaysRemaining,
  getSubjectBarColor,
  getSubjectTextColor,
} from '../utils/studyHelpers';

export function SubjectsView() {
  const {
    subjects,
    exams,
    documents,
    selectedSubjectId,
    addSubject,
    openExamWorkspace,
    openDocument,
  } = useStudy();

  const [activeId, setActiveId] = useState<string>(
    selectedSubjectId ?? subjects[0]?.id ?? ''
  );
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [instructor, setInstructor] = useState('');
  const [room, setRoom] = useState('');
  const [credits, setCredits] = useState(3);
  const [targetGrade, setTargetGrade] = useState('A');
  const [accent, setAccent] = useState<SubjectAccent>('lavender');

  const activeSubject = subjects.find((s) => s.id === activeId) ?? subjects[0];
  const subExams = exams.filter((e) => e.subjectId === activeSubject?.id);
  const subDocs = documents.filter((d) => d.subjectId === activeSubject?.id);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    addSubject({
      code,
      name,
      instructor: instructor || 'Faculty TBA',
      room: room || 'Hall TBA',
      credits,
      targetGrade,
      accent,
    });
    setCode('');
    setName('');
    setInstructor('');
    setRoom('');
    setAdding(false);
  };

  return (
    <div className="max-w-[1180px] mx-auto px-6 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            My Subjects
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
            Enrolled courses, instructors, syllabus completion, and linked materials.
          </p>
        </div>
        <button
          onClick={() => setAdding((v) => !v)}
          className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add subject
        </button>
      </div>

      {adding && (
        <form onSubmit={handleCreate} className="card-surface rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Course code (e.g. STAT 310)"
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px]"
            />
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Subject name"
              className="sm:col-span-2 h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px]"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="Instructor"
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px]"
            />
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Room"
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px]"
            />
            <input
              type="number"
              min={1}
              max={6}
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value))}
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] font-mono-tabular"
            />
            <select
              value={accent}
              onChange={(e) => setAccent(e.target.value as SubjectAccent)}
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px]"
            >
              <option value="lavender">Lavender</option>
              <option value="blue">Muted Blue</option>
              <option value="sage">Sage</option>
              <option value="amber">Warm Amber</option>
              <option value="slate">Slate</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-3.5 py-1.5 rounded-lg text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium"
            >
              Save Subject
            </button>
          </div>
        </form>
      )}

      {subjects.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center space-y-3">
          <h2 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            No subjects added yet
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Add your courses to organize exams, notes, and syllabus progress by subject.
          </p>
          <button
            onClick={() => setAdding(true)}
            className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add your first subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Subject Cards List */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {subjects.map((sub) => {
              const isSelected = activeSubject?.id === sub.id;
              const examCount = exams.filter((e) => e.subjectId === sub.id).length;
              const docCount = documents.filter((d) => d.subjectId === sub.id).length;
              return (
                <button
                  key={sub.id}
                  onClick={() => setActiveId(sub.id)}
                  className={`text-left card-surface rounded-2xl p-5 transition-colors space-y-3 ${
                    isSelected ? 'border-[var(--accent-lavender)]' : 'hover:border-[var(--ink-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[12px]">
                    <span className={`font-mono-tabular font-semibold ${getSubjectTextColor(sub.accent)}`}>
                      {sub.code}
                    </span>
                    <span className="text-[var(--ink-muted)] font-mono-tabular">
                      {sub.credits} cr · Target {sub.targetGrade}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display text-[16px] font-semibold text-[var(--ink-primary)]">
                      {sub.name}
                    </h2>
                    <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
                      {sub.instructor}
                    </p>
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-[12px] text-[var(--ink-muted)]">
                      <span>Syllabus progress</span>
                      <span className="font-mono-tabular">{sub.syllabusProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${getSubjectBarColor(sub.accent)}`}
                        style={{ width: `${sub.syllabusProgress}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-[12px] text-[var(--ink-muted)] pt-1">
                    {examCount} exam · {docCount} docs
                  </div>
                </button>
              );
            })}
          </div>

        {/* Subject Inspector */}
        {activeSubject && (
          <section className="lg:col-span-5 card-surface rounded-2xl p-6 space-y-5">
            <div className="space-y-1 border-b border-[var(--border-hairline)] pb-4">
              <div className="flex items-center gap-2 text-[12px] font-mono-tabular">
                <BookOpen className="w-3.5 h-3.5 text-[var(--accent-lavender)]" />
                <span className={getSubjectTextColor(activeSubject.accent)}>
                  {activeSubject.code}
                </span>
                <span className="text-[var(--ink-muted)]">·</span>
                <span className="text-[var(--ink-muted)]">{activeSubject.room}</span>
              </div>
              <h2 className="font-display text-[20px] font-semibold text-[var(--ink-primary)]">
                {activeSubject.name}
              </h2>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                {activeSubject.instructor} · {activeSubject.credits} credits
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-[12.5px] font-medium text-[var(--ink-muted)]">
                Exams ({subExams.length})
              </p>
              {subExams.length === 0 ? (
                <p className="text-[13px] text-[var(--ink-muted)]">
                  No exams linked to this subject yet.
                </p>
              ) : (
                subExams.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => openExamWorkspace(ex.id)}
                    className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-85 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GraduationCap className="w-4 h-4 text-[var(--accent-lavender)] shrink-0" />
                      <span className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                        {ex.name}
                      </span>
                    </div>
                    <span className="text-[12px] font-mono-tabular text-[var(--accent-lavender)] shrink-0">
                      {getDaysRemaining(ex.date)}d left
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="space-y-2.5">
              <p className="text-[12.5px] font-medium text-[var(--ink-muted)]">
                Notes & Documents ({subDocs.length})
              </p>
              {subDocs.length === 0 ? (
                <p className="text-[13px] text-[var(--ink-muted)]">
                  No documents linked yet.
                </p>
              ) : (
                subDocs.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => openDocument(doc.id)}
                    className="w-full text-left p-3 rounded-xl bg-[var(--bg-subtle)] hover:opacity-85 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[var(--accent-blue)] shrink-0" />
                      <span className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                        {doc.title}
                      </span>
                    </div>
                    <span className="text-[11.5px] text-[var(--ink-muted)] shrink-0">
                      {doc.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>
        )}
      </div>
      )}
    </div>
  );
}
