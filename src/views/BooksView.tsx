import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  Calendar,
  Check,
  Edit3,
  Library,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { TODAY_ISO } from '../data/initialData';
import { BookSource, BookStatus, StudyBook } from '../types/study';
import {
  formatShortDate,
  getDaysRemaining,
  getSubjectTextColor,
} from '../utils/studyHelpers';

type BookFilter = 'all' | 'Library' | 'Reading' | 'Completed';

interface BookModalProps {
  open: boolean;
  initialBook?: StudyBook | null;
  onClose: () => void;
}

export function BookModal({ open, initialBook, onClose }: BookModalProps) {
  const { subjects, addBook, updateBook } = useStudy();
  const [title, setTitle] = useState(initialBook?.title ?? '');
  const [author, setAuthor] = useState(initialBook?.author ?? '');
  const [source, setSource] = useState<BookSource>(initialBook?.source ?? 'Library');
  const [libraryCallNumber, setLibraryCallNumber] = useState(
    initialBook?.libraryCallNumber ?? ''
  );
  const initialSubjectText = initialBook
    ? subjects.find((s) => s.id === initialBook.subjectId)?.name ??
      initialBook.subjectName ??
      ''
    : '';
  const [subjectText, setSubjectText] = useState(initialSubjectText);
  const [readUntilDate, setReadUntilDate] = useState(
    initialBook?.readUntilDate ?? TODAY_ISO
  );
  const [libraryReturnDate, setLibraryReturnDate] = useState(
    initialBook?.libraryReturnDate ?? ''
  );
  const [totalPages, setTotalPages] = useState(
    initialBook ? String(initialBook.totalPages) : '240'
  );
  const [currentPage, setCurrentPage] = useState(
    initialBook ? String(initialBook.currentPage) : '0'
  );
  const [status, setStatus] = useState<BookStatus>(initialBook?.status ?? 'Reading');
  const [notes, setNotes] = useState(initialBook?.notes ?? '');

  useEffect(() => {
    if (open) {
      setTitle(initialBook?.title ?? '');
      setAuthor(initialBook?.author ?? '');
      setSource(initialBook?.source ?? 'Library');
      setLibraryCallNumber(initialBook?.libraryCallNumber ?? '');
      const matched = initialBook
        ? subjects.find((s) => s.id === initialBook.subjectId)
        : undefined;
      setSubjectText(matched?.name ?? initialBook?.subjectName ?? '');
      setReadUntilDate(initialBook?.readUntilDate ?? TODAY_ISO);
      setLibraryReturnDate(initialBook?.libraryReturnDate ?? '');
      setTotalPages(initialBook ? String(initialBook.totalPages) : '240');
      setCurrentPage(initialBook ? String(initialBook.currentPage) : '0');
      setStatus(initialBook?.status ?? 'Reading');
      setNotes(initialBook?.notes ?? '');
    }
  }, [open, initialBook, subjects]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !readUntilDate) return;
    const total = Math.max(0, Number(totalPages) || 0);
    const current = Math.max(
      0,
      Math.min(total > 0 ? total : Infinity, Number(currentPage) || 0)
    );
    const computedStatus: BookStatus =
      total > 0 && current >= total ? 'Completed' : status;

    const cleanSubject = subjectText.trim();
    const matchedSubject = subjects.find(
      (s) =>
        s.name.toLowerCase() === cleanSubject.toLowerCase() ||
        s.code.toLowerCase() === cleanSubject.toLowerCase()
    );

    if (initialBook) {
      updateBook(initialBook.id, {
        title: title.trim(),
        author: author.trim(),
        source,
        libraryCallNumber: libraryCallNumber.trim(),
        subjectId: matchedSubject?.id ?? '',
        subjectName: matchedSubject ? matchedSubject.name : cleanSubject,
        readUntilDate,
        libraryReturnDate: source === 'Library' ? libraryReturnDate : '',
        totalPages: total,
        currentPage: current,
        status: computedStatus,
        notes: notes.trim(),
      });
    } else {
      addBook({
        title: title.trim(),
        author: author.trim(),
        source,
        libraryCallNumber: libraryCallNumber.trim(),
        subjectId: matchedSubject?.id ?? '',
        subjectName: matchedSubject ? matchedSubject.name : cleanSubject,
        readUntilDate,
        libraryReturnDate: source === 'Library' ? libraryReturnDate : '',
        totalPages: total,
        currentPage: current,
        status: computedStatus,
        notes: notes.trim(),
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-lg card-surface rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
            {initialBook ? 'Edit book' : 'Add book'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Book title
            </label>
            <input
              required
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter book title"
              className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name (optional)"
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                Book source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as BookSource)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              >
                <option value="Library">Library book</option>
                <option value="Personal">Personal copy</option>
                <option value="Digital">Digital / PDF</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                Read until (deadline)
              </label>
              <input
                required
                type="date"
                value={readUntilDate}
                onChange={(e) => setReadUntilDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
            </div>

            {source === 'Library' ? (
              <div>
                <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                  Library return date (optional)
                </label>
                <input
                  type="date"
                  value={libraryReturnDate}
                  onChange={(e) => setLibraryReturnDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] font-mono-tabular text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BookStatus)}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)]"
                >
                  <option value="To Read">To Read</option>
                  <option value="Reading">Reading</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            )}
          </div>

          {source === 'Library' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                  Library / Call number
                </label>
                <input
                  type="text"
                  value={libraryCallNumber}
                  onChange={(e) => setLibraryCallNumber(e.target.value)}
                  placeholder="Optional (e.g., Main Library · QA303)"
                  className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as BookStatus)}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)]"
                >
                  <option value="To Read">To Read</option>
                  <option value="Reading">Reading</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                Pages read
              </label>
              <input
                type="number"
                min={0}
                value={currentPage}
                onChange={(e) => setCurrentPage(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] font-mono-tabular text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                Total pages
              </label>
              <input
                type="number"
                min={0}
                value={totalPages}
                onChange={(e) => setTotalPages(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] font-mono-tabular text-[var(--ink-primary)]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
                Subject
              </label>
              <input
                type="text"
                list="book-subject-suggestions"
                value={subjectText}
                onChange={(e) => setSubjectText(e.target.value)}
                placeholder="Type subject (optional)"
                className="w-full h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
              />
              {subjects.length > 0 && (
                <datalist id="book-subject-suggestions">
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Reading notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Chapters to cover, key sections, or reminders..."
              className="w-full p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-lavender)]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95"
            >
              {initialBook ? 'Save changes' : 'Add book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function getDeadlineSummary(dateIso: string, completed: boolean) {
  const days = getDaysRemaining(dateIso);
  if (completed) {
    return {
      text: `Finished · Target ${formatShortDate(dateIso)}`,
      tone: 'text-[var(--ink-muted)]',
    };
  }
  if (days < 0) {
    return {
      text: `Overdue by ${Math.abs(days)}d`,
      tone: 'text-rose-600 dark:text-rose-400',
    };
  }
  if (days === 0) {
    return {
      text: 'Read by today',
      tone: 'text-amber-600 dark:text-amber-400',
    };
  }
  if (days <= 5) {
    return {
      text: `${days}d left`,
      tone: 'text-amber-600 dark:text-amber-400',
    };
  }
  return {
    text: `${days}d left`,
    tone: 'text-[var(--accent-lavender)]',
  };
}

export function BooksView({
  onOpenCreateBook,
}: {
  onOpenCreateBook: () => void;
}) {
  const { books, subjects, updateBook, deleteBook } = useStudy();
  const [filter, setFilter] = useState<BookFilter>('all');
  const [query, setQuery] = useState('');
  const [editingBook, setEditingBook] = useState<StudyBook | null>(null);

  const libraryCount = books.filter((b) => b.source === 'Library').length;
  const dueSoonCount = books.filter(
    (b) => b.status !== 'Completed' && getDaysRemaining(b.readUntilDate) <= 7
  ).length;
  const completedCount = books.filter((b) => b.status === 'Completed').length;

  const filteredBooks = books
    .filter((book) => {
      if (filter === 'Library' && book.source !== 'Library') return false;
      if (filter === 'Reading' && book.status === 'Completed') return false;
      if (filter === 'Completed' && book.status !== 'Completed') return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const matches =
          book.title.toLowerCase().includes(q) ||
          book.author.toLowerCase().includes(q) ||
          (book.subjectName ?? '').toLowerCase().includes(q) ||
          (book.libraryCallNumber ?? '').toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.status === 'Completed' && b.status !== 'Completed') return 1;
      if (a.status !== 'Completed' && b.status === 'Completed') return -1;
      return getDaysRemaining(a.readUntilDate) - getDaysRemaining(b.readUntilDate);
    });

  const handleStepPages = (book: StudyBook, delta: number) => {
    const nextPage = Math.max(
      0,
      Math.min(book.totalPages > 0 ? book.totalPages : Infinity, book.currentPage + delta)
    );
    const nextStatus: BookStatus =
      book.totalPages > 0 && nextPage >= book.totalPages
        ? 'Completed'
        : nextPage > 0 && book.status === 'To Read'
          ? 'Reading'
          : book.status;
    updateBook(book.id, { currentPage: nextPage, status: nextStatus });
  };

  const handleToggleCompleted = (book: StudyBook) => {
    if (book.status === 'Completed') {
      updateBook(book.id, { status: 'Reading' });
    } else {
      updateBook(book.id, {
        status: 'Completed',
        currentPage: book.totalPages > 0 ? book.totalPages : book.currentPage,
      });
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-7 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            Books & Library
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
            Track library loans, reading deadlines, and page progress.
          </p>
        </div>

        <button
          onClick={onOpenCreateBook}
          className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          Add book
        </button>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface rounded-2xl p-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Total books</p>
          <p className="font-mono-tabular text-[24px] font-semibold text-[var(--ink-primary)] mt-1">
            {books.length}
          </p>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Library books</p>
          <p className="font-mono-tabular text-[24px] font-semibold text-[var(--ink-primary)] mt-1">
            {libraryCount}
          </p>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Read within 7 days</p>
          <p className="font-mono-tabular text-[24px] font-semibold text-[var(--accent-lavender)] mt-1">
            {dueSoonCount}
          </p>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <p className="text-[12px] text-[var(--ink-muted)]">Finished</p>
          <p className="font-mono-tabular text-[24px] font-semibold text-[var(--ink-primary)] mt-1">
            {completedCount}
          </p>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 card-surface rounded-xl p-1 self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'Library', label: 'Library books' },
              { id: 'Reading', label: 'Active' },
              { id: 'Completed', label: 'Finished' },
            ] as { id: BookFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors ${
                filter === tab.id
                  ? 'bg-[var(--accent-lavender-soft)] text-[var(--accent-lavender)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search books, authors, call #..."
            className="w-full h-9 pl-9 pr-3 rounded-lg card-surface text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-lavender)]"
          />
        </div>
      </div>

      {/* Book List / Empty State */}
      {books.length === 0 ? (
        <section className="card-surface rounded-2xl p-10 text-center space-y-3">
          <Library className="w-8 h-8 text-[var(--accent-lavender)] mx-auto" />
          <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
            No books added yet
          </h2>
          <p className="text-[13.5px] text-[var(--ink-muted)] max-w-md mx-auto">
            Add your library books and reading deadlines to keep track of which book needs to be finished by when.
          </p>
          <button
            onClick={onOpenCreateBook}
            className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add your first book
          </button>
        </section>
      ) : filteredBooks.length === 0 ? (
        <section className="card-surface rounded-2xl p-8 text-center text-[13.5px] text-[var(--ink-muted)]">
          No books match the current filter.
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBooks.map((book) => {
            const sub = subjects.find((s) => s.id === book.subjectId);
            const isDone = book.status === 'Completed';
            const percent =
              book.totalPages > 0
                ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100))
                : isDone
                  ? 100
                  : 0;
            const deadline = getDeadlineSummary(book.readUntilDate, isDone);

            return (
              <div
                key={book.id}
                className="card-surface rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleCompleted(book)}
                        aria-label={
                          isDone ? `Mark "${book.title}" as reading` : `Mark "${book.title}" as completed`
                        }
                        className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isDone
                            ? 'bg-[var(--accent-lavender)] border-[var(--accent-lavender)] text-white'
                            : 'border-[var(--border-hairline)] hover:border-[var(--accent-lavender)]'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </button>

                      <div className="min-w-0">
                        <h3
                          className={`font-display text-[16px] font-semibold leading-snug ${
                            isDone
                              ? 'line-through text-[var(--ink-muted)]'
                              : 'text-[var(--ink-primary)]'
                          }`}
                        >
                          {book.title}
                        </h3>
                        <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5 truncate">
                          {[
                            book.author || null,
                            book.source === 'Library' ? 'Library book' : book.source,
                            book.libraryCallNumber || null,
                            sub ? sub.code : book.subjectName || null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingBook(book)}
                        aria-label={`Edit ${book.title}`}
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBook(book.id)}
                        aria-label={`Delete ${book.title}`}
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-rose-600 hover:bg-[var(--bg-subtle)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Read-until & Return Dates */}
                  <div className="p-3 rounded-xl bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
                      <Calendar className="w-3.5 h-3.5 text-[var(--accent-lavender)] shrink-0" />
                      <span>
                        Read until{' '}
                        <strong className="font-medium text-[var(--ink-primary)] font-mono-tabular">
                          {formatShortDate(book.readUntilDate)}
                        </strong>
                      </span>
                    </div>
                    <span className={`font-mono-tabular font-semibold ${deadline.tone}`}>
                      {deadline.text}
                    </span>
                  </div>

                  {book.source === 'Library' && book.libraryReturnDate && (
                    <div className="flex items-center gap-2 text-[12px] text-[var(--ink-muted)] px-1">
                      <BookMarked className="w-3.5 h-3.5 text-[var(--accent-blue)] shrink-0" />
                      <span>
                        Library return due{' '}
                        <span className="font-mono-tabular text-[var(--ink-secondary)]">
                          {formatShortDate(book.libraryReturnDate)}
                        </span>
                      </span>
                    </div>
                  )}

                  {book.notes && (
                    <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed px-1">
                      {book.notes}
                    </p>
                  )}
                </div>

                {/* Progress & Quick Page Controls */}
                <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[var(--ink-muted)]">
                      Reading progress
                      {(sub || book.subjectName) && (
                        <>
                          {' · '}
                          <span className={sub ? getSubjectTextColor(sub.accent) : 'text-[var(--ink-secondary)]'}>
                            {sub ? sub.name : book.subjectName}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="font-mono-tabular font-medium text-[var(--ink-primary)]">
                      {book.totalPages > 0
                        ? `${book.currentPage} / ${book.totalPages} pages (${percent}%)`
                        : book.status}
                    </span>
                  </div>

                  {book.totalPages > 0 && (
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-lavender)] transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <select
                      value={book.status}
                      onChange={(e) =>
                        updateBook(book.id, { status: e.target.value as BookStatus })
                      }
                      aria-label="Reading status"
                      className="h-8 px-2.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[12px] text-[var(--ink-primary)]"
                    >
                      <option value="To Read">To Read</option>
                      <option value="Reading">Reading</option>
                      <option value="Completed">Completed</option>
                    </select>

                    {book.totalPages > 0 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepPages(book, -10)}
                          className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] text-[12px] font-mono-tabular text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                        >
                          -10p
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepPages(book, 10)}
                          className="h-8 px-2.5 rounded-lg border border-[var(--border-hairline)] text-[12px] font-mono-tabular text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                        >
                          +10p
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {editingBook && (
        <BookModal
          open={true}
          initialBook={editingBook}
          onClose={() => setEditingBook(null)}
        />
      )}
    </div>
  );
}
