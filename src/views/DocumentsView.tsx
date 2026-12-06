import React, { useState } from 'react';
import { ExternalLink, FileText, Paperclip, Plus, Search, Star, Trash2, Upload } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { DocumentType } from '../types/study';

function isSafeHttpsUrl(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function DocumentsView({
  onOpenCreateDocument,
}: {
  onOpenCreateDocument: (mode?: 'note' | 'upload') => void;
}) {
  const {
    documents,
    subjects,
    exams,
    selectedDocId,
    updateDocument,
    deleteDocument,
    openDocument,
  } = useStudy();

  const [filterQuery, setFilterQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const activeDoc =
    documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;

  const filteredDocs = documents.filter((d) => {
    const matchesQ =
      !filterQuery.trim() ||
      d.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
      d.content.toLowerCase().includes(filterQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || d.type === typeFilter;
    return matchesQ && matchesType;
  });

  const wordCount = activeDoc
    ? activeDoc.content.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const safeDownloadUrl = isSafeHttpsUrl(activeDoc?.downloadUrl)
    ? activeDoc?.downloadUrl
    : undefined;
  const isImageAttachment = Boolean(
    safeDownloadUrl && activeDoc?.mimeType?.startsWith('image/')
  );
  const isPdfAttachment = Boolean(
    safeDownloadUrl &&
      (activeDoc?.mimeType === 'application/pdf' ||
        activeDoc?.fileName?.toLowerCase().endsWith('.pdf'))
  );

  return (
    <div className="max-w-[1220px] mx-auto px-6 py-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            Documents & Notes
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
            Clean Notion-style study notes, formula sheets, and uploaded lecture packets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenCreateDocument('upload')}
            className="h-9 px-3.5 rounded-lg card-surface text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4 text-[var(--accent-blue)]" />
            Upload file
          </button>
          <button
            onClick={() => onOpenCreateDocument('note')}
            className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New note
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Library List */}
        <aside className="lg:col-span-4 card-surface rounded-2xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-2.5" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter notes..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[var(--bg-subtle)] text-[13px] text-[var(--ink-primary)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {['all', 'Note', 'Summary', 'Formula Sheet', 'PDF Upload'].map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors ${
                  typeFilter === t
                    ? 'bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {t === 'all' ? 'All' : t}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[var(--border-hairline)] max-h-[540px] overflow-y-auto">
            {filteredDocs.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-[var(--ink-muted)]">
                No documents match your filter.
              </p>
            ) : (
              filteredDocs.map((doc) => {
                const sub = subjects.find((s) => s.id === doc.subjectId);
                const isActive = activeDoc?.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    onClick={() => openDocument(doc.id)}
                    className={`w-full text-left py-3 px-2.5 rounded-xl transition-colors ${
                      isActive ? 'bg-[var(--accent-lavender-soft)]/50' : 'hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-[var(--accent-lavender)] shrink-0" />
                        <p className="text-[13.5px] font-medium text-[var(--ink-primary)] truncate">
                          {doc.title}
                        </p>
                      </div>
                      {doc.starred && (
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0 mt-0.5" />
                      )}
                    </div>
                    <p className="text-[11.5px] text-[var(--ink-muted)] mt-1 pl-6">
                      {sub ? `${sub.code} · ` : ''}
                      {doc.type} · {doc.lastOpenedAt}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Live Editor */}
        <section className="lg:col-span-8 card-surface rounded-2xl p-6 sm:p-8 min-h-[580px] flex flex-col">
          {!activeDoc ? (
            <div className="m-auto text-center space-y-3">
              <p className="text-[15px] text-[var(--ink-secondary)]">
                No document selected yet. Create a new note or upload a file to start writing.
              </p>
              <button
                onClick={() => onOpenCreateDocument('note')}
                className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Create your first note
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                <div className="flex flex-wrap items-center gap-2.5 text-[12.5px]">
                  <select
                    value={activeDoc.subjectId}
                    onChange={(e) =>
                      updateDocument(activeDoc.id, { subjectId: e.target.value })
                    }
                    className="h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--ink-primary)] focus:outline-none"
                  >
                    <option value="">General</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} · {s.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={activeDoc.type}
                    onChange={(e) =>
                      updateDocument(activeDoc.id, {
                        type: e.target.value as DocumentType,
                      })
                    }
                    className="h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--ink-primary)] focus:outline-none"
                  >
                    <option value="Note">Note</option>
                    <option value="Summary">Summary</option>
                    <option value="Formula Sheet">Formula Sheet</option>
                    <option value="PDF Upload">PDF Upload</option>
                  </select>

                  <select
                    value={activeDoc.examId ?? ''}
                    onChange={(e) =>
                      updateDocument(activeDoc.id, {
                        examId: e.target.value || undefined,
                      })
                    }
                    className="h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--ink-primary)] focus:outline-none"
                  >
                    <option value="">No linked exam</option>
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono-tabular text-[var(--ink-muted)]">
                    {wordCount} words
                  </span>
                  <button
                    onClick={() =>
                      updateDocument(activeDoc.id, { starred: !activeDoc.starred })
                    }
                    aria-label="Star document"
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        activeDoc.starred ? 'fill-amber-400 text-amber-400' : ''
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => deleteDocument(activeDoc.id)}
                    aria-label="Delete document"
                    className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {activeDoc.fileName && (
                <div className="mt-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] overflow-hidden">
                  <div className="px-3.5 py-2.5 text-[12.5px] text-[var(--ink-secondary)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Paperclip className="w-3.5 h-3.5 text-[var(--accent-lavender)] shrink-0" />
                      <span className="truncate font-medium text-[var(--ink-primary)]">
                        {activeDoc.fileName}
                      </span>
                      {activeDoc.fileSize && (
                        <span className="font-mono-tabular text-[var(--ink-muted)] shrink-0">
                          · {activeDoc.fileSize}
                        </span>
                      )}
                    </div>
                    {safeDownloadUrl && (
                      <a
                        href={safeDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] font-medium text-[var(--accent-lavender)] hover:opacity-85 shrink-0"
                      >
                        <span>Open / Download</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {isImageAttachment && safeDownloadUrl && (
                    <div className="border-t border-[var(--border-hairline)] p-3 bg-[var(--bg-surface)]">
                      <img
                        src={safeDownloadUrl}
                        alt={activeDoc.fileName}
                        className="max-h-72 rounded-lg mx-auto object-contain"
                      />
                    </div>
                  )}

                  {isPdfAttachment && safeDownloadUrl && (
                    <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                      <iframe
                        src={safeDownloadUrl}
                        title={activeDoc.fileName}
                        className="w-full h-80 border-0"
                      />
                    </div>
                  )}
                </div>
              )}

              <input
                type="text"
                value={activeDoc.title}
                onChange={(e) =>
                  updateDocument(activeDoc.id, { title: e.target.value })
                }
                className="mt-5 font-display text-[24px] font-semibold text-[var(--ink-primary)] bg-transparent focus:outline-none"
              />

              <textarea
                value={activeDoc.content}
                onChange={(e) =>
                  updateDocument(activeDoc.id, { content: e.target.value })
                }
                placeholder="Start writing structured study notes..."
                className="mt-4 flex-1 w-full bg-transparent text-[15px] leading-[1.7] text-[var(--ink-primary)] focus:outline-none resize-none min-h-[380px]"
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
