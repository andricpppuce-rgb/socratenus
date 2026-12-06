import React, { useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStudy } from '../context/StudyContext';
import { TODAY_ISO } from '../data/initialData';
import { sanitizeFirestoreId } from '../services/firestoreSync';
import { formatBytes, uploadDocumentToCloud } from '../services/storageService';
import { DocumentType, ExamDifficulty, TaskType } from '../types/study';

export function CreateExamModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { subjects, addExam, openExamWorkspace } = useStudy();
  const [name, setName] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [date, setDate] = useState('2026-12-15');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [difficulty, setDifficulty] = useState<ExamDifficulty>('Standard');
  const [description, setDescription] = useState('');
  const [chapters, setChapters] = useState<string[]>([]);
  const [newChapter, setNewChapter] = useState('');

  if (!open) return null;

  const handleAddChapter = () => {
    if (!newChapter.trim()) return;
    setChapters((prev) => [...prev, newChapter.trim()]);
    setNewChapter('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !date) return;
    const id = addExam({
      name,
      subjectId,
      date,
      time,
      location,
      difficulty,
      description,
      chapterTitles: chapters,
    });
    setName('');
    setDescription('');
    onClose();
    openExamWorkspace(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-xl card-surface rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
          <h2 className="font-display font-semibold text-[17px] text-[var(--ink-primary)]">
            Create New Exam
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Exam Name
            </label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Exam title"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              >
                <option value="">General / No subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Exam Date
              </label>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Time Slot
              </label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="09:00 - 11:00"
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as ExamDifficulty)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
              >
                <option value="Foundation">Foundation</option>
                <option value="Standard">Standard</option>
                <option value="Challenging">Challenging</option>
                <option value="Intensive">Intensive</option>
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Room or hall"
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write exam scope or details..."
              className="w-full p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Chapters Included ({chapters.length})
            </label>
            {chapters.length > 0 && (
              <div className="space-y-1.5 mb-2 max-h-36 overflow-y-auto">
                {chapters.map((ch, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] text-[13px]"
                  >
                    <span className="truncate text-[var(--ink-primary)]">{ch}</span>
                    <button
                      type="button"
                      onClick={() => setChapters((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[var(--ink-muted)] hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={newChapter}
                onChange={(e) => setNewChapter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChapter();
                  }
                }}
                placeholder="Type chapter title and click Add..."
                className="flex-1 h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddChapter}
                className="px-3 h-9 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95"
            >
              Create Exam Workspace
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreateTaskModal({
  open,
  onClose,
  defaultDate,
  defaultExamId,
}: {
  open: boolean;
  onClose: () => void;
  defaultDate?: string;
  defaultExamId?: string;
}) {
  const { subjects, exams, addTask } = useStudy();
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [examId, setExamId] = useState(defaultExamId ?? '');
  const [date, setDate] = useState(defaultDate ?? TODAY_ISO);
  const [timeBlock, setTimeBlock] = useState('09:00 - 10:00');
  const [durationMin, setDurationMin] = useState(60);
  const [type, setType] = useState<TaskType>('Revision');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      subjectId,
      examId: examId || undefined,
      date,
      timeBlock,
      durationMin,
      type,
    });
    setTitle('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md card-surface rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
          <h2 className="font-display font-semibold text-[17px] text-[var(--ink-primary)]">
            Add Study Task
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Task or Session Title
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Write your task..."
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TaskType)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
              >
                <option value="Revision">Revision</option>
                <option value="Practice">Practice</option>
                <option value="Assignment">Assignment</option>
                <option value="Lecture">Lecture</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Link to Exam (optional)
            </label>
            <select
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
            >
              <option value="">No linked exam</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Time Block
              </label>
              <input
                type="text"
                value={timeBlock}
                onChange={(e) => setTimeBlock(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Minutes
              </label>
              <input
                type="number"
                min={15}
                max={240}
                step={15}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full h-10 px-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95"
            >
              Save Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function CreateDocumentModal({
  open,
  mode,
  onClose,
}: {
  open: boolean;
  mode: 'note' | 'upload';
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { subjects, exams, addDocument, openDocument } = useStudy();
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [examId, setExamId] = useState('');
  const [type, setType] = useState<DocumentType>(mode === 'upload' ? 'PDF Upload' : 'Note');
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('File exceeds the 25 MB upload limit.');
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
    setFileSize(formatBytes(file.size));
    if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''));
    setType('PDF Upload');
    if (file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setContent(reader.result);
      };
      reader.readAsText(file);
    }
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setSelectedFile(null);
    setFileName('');
    setFileSize('');
    setUploadProgress(0);
    setUploadError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setUploadError('');

    const docId = sanitizeFirestoreId(`doc-${Date.now()}`, 'doc');
    let cloudFileMeta: {
      fileSizeBytes?: number;
      mimeType?: string;
      storagePath?: string;
      downloadUrl?: string;
      fileSize?: string;
      fileName?: string;
    } = {};

    if (selectedFile) {
      if (!user) {
        setUploadError('Please sign in to upload files to cloud storage.');
        return;
      }
      setUploading(true);
      setUploadProgress(5);
      try {
        const uploaded = await uploadDocumentToCloud(
          user.uid,
          docId,
          selectedFile,
          (pct) => setUploadProgress(pct)
        );
        cloudFileMeta = {
          fileName: uploaded.fileName,
          fileSize: uploaded.fileSizeLabel,
          fileSizeBytes: uploaded.fileSizeBytes,
          mimeType: uploaded.mimeType,
          storagePath: uploaded.storagePath,
          downloadUrl: uploaded.downloadUrl,
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to upload file to cloud storage.';
        setUploadError(
          `Cloud upload failed: ${message}. Make sure Firebase Storage and storage rules are enabled in your Firebase project.`
        );
        setUploading(false);
        return;
      }
    }

    const id = addDocument({
      id: docId,
      title: title || fileName || 'Untitled Note',
      subjectId,
      examId: examId || undefined,
      type,
      content,
      fileName: cloudFileMeta.fileName ?? (fileName || undefined),
      fileSize: cloudFileMeta.fileSize ?? (fileSize || undefined),
      fileSizeBytes: cloudFileMeta.fileSizeBytes,
      mimeType: cloudFileMeta.mimeType,
      storagePath: cloudFileMeta.storagePath,
      downloadUrl: cloudFileMeta.downloadUrl,
    });

    setUploading(false);
    resetForm();
    onClose();
    openDocument(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-lg card-surface rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 flex items-center justify-between border-b border-[var(--border-hairline)]">
          <h2 className="font-display font-semibold text-[17px] text-[var(--ink-primary)]">
            {mode === 'upload' ? 'Upload Study Document' : 'Create New Note'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {mode === 'upload' && (
            <label className="block border border-dashed border-[var(--border-hairline)] rounded-xl p-5 text-center cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors">
              <Upload className="w-5 h-5 mx-auto mb-2 text-[var(--accent-lavender)]" />
              <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                {fileName
                  ? `${fileName} (${fileSize})`
                  : 'Select a PDF, image, revision sheet, or text file'}
              </p>
              <p className="text-[12px] text-[var(--ink-muted)] mt-0.5">
                Encrypted & stored privately in your cloud STUDYSPACE library (max 25 MB)
              </p>
              <input
                type="file"
                accept=".pdf,image/*,.txt,.md,.doc,.docx,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}

          {uploading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[12px] text-[var(--ink-secondary)]">
                <span>Uploading to secure cloud storage...</span>
                <span className="font-mono-tabular">{uploadProgress}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-lavender)] transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {uploadError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-600">
              {uploadError}
            </div>
          )}

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Document Title
            </label>
            <input
              required={!fileName}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                Document Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as DocumentType)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
              >
                <option value="Note">Note</option>
                <option value="Summary">Summary</option>
                <option value="Formula Sheet">Formula Sheet</option>
                <option value="PDF Upload">PDF Upload</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Linked Exam (optional)
            </label>
            <select
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
            >
              <option value="">None</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Notes
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your notes here..."
              className="w-full p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="px-4 py-2 rounded-lg text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95 disabled:opacity-60"
            >
              {uploading ? 'Uploading...' : 'Open in Documents'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

