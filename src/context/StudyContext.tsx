import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_BOOKS,
  INITIAL_DOCUMENTS,
  INITIAL_EXAMS,
  INITIAL_FLASHCARD_DECKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SETTINGS,
  INITIAL_SUBJECTS,
  INITIAL_TASKS,
  INITIAL_WEEKLY_PROGRESS,
  INITIAL_WORKSPACE_TILES,
  TODAY_ISO,
} from '../data/initialData';
import {
  clearAllUserWorkspaceData,
  createNotificationDoc,
  createOrUpdateBook,
  createOrUpdateDeck,
  createOrUpdateDocument,
  createOrUpdateExam,
  createOrUpdateSubject,
  createOrUpdateTask,
  createOrUpdateTile,
  ensureUserAccountAndMigrate,
  markNotificationReadDoc,
  removeBookDoc,
  removeDocumentDoc,
  removeExamDoc,
  removeTaskDoc,
  removeTileDoc,
  sanitizeFirestoreId,
  subscribeUserWorkspace,
  syncUserSettingsPatch,
  syncUserStats,
  upsertWeeklyPoint,
} from '../services/firestoreSync';
import { deleteCloudFile } from '../services/storageService';
import {
  AccountStatus,
  BookSource,
  BookStatus,
  CardMastery,
  ChapterConfidence,
  DailyStudyPoint,
  DocumentType,
  Exam,
  ExamDifficulty,
  FlashcardDeck,
  NavPage,
  NotificationItem,
  StudyBook,
  StudyDocument,
  Subject,
  SubjectAccent,
  TaskItem,
  TileTint,
  TileType,
  UserRole,
  UserSettings,
  UserWorkspaceStats,
  WorkspaceTile,
} from '../types/study';
import { useAuth } from './AuthContext';

interface WorkspaceState {
  subjects: Subject[];
  exams: Exam[];
  tasks: TaskItem[];
  documents: StudyDocument[];
  books: StudyBook[];
  decks: FlashcardDeck[];
  tiles: WorkspaceTile[];
  weeklyProgress: DailyStudyPoint[];
  notifications: NotificationItem[];
  settings: UserSettings;
}

const EMPTY_WORKSPACE: WorkspaceState = {
  subjects: INITIAL_SUBJECTS,
  exams: INITIAL_EXAMS,
  tasks: INITIAL_TASKS,
  documents: INITIAL_DOCUMENTS,
  books: INITIAL_BOOKS,
  decks: INITIAL_FLASHCARD_DECKS,
  tiles: INITIAL_WORKSPACE_TILES,
  weeklyProgress: INITIAL_WEEKLY_PROGRESS,
  notifications: INITIAL_NOTIFICATIONS,
  settings: INITIAL_SETTINGS,
};

function computeStatsAndStorage(s: WorkspaceState): {
  stats: UserWorkspaceStats;
  storageUsedBytes: number;
} {
  const storageUsedBytes = s.documents.reduce(
    (sum, doc) => sum + (Number(doc.fileSizeBytes) || 0),
    0
  );
  return {
    storageUsedBytes,
    stats: {
      subjects: s.subjects.length,
      exams: s.exams.length,
      tasks: s.tasks.length,
      books: s.books.length,
      documents: s.documents.length,
      flashcards: s.decks.length,
      tiles: s.tiles.length,
    },
  };
}

interface StudyContextValue extends WorkspaceState {
  workspaceLoading: boolean;
  accountStatus: AccountStatus;
  userRole: UserRole;
  activePage: NavPage;
  selectedExamId: string | null;
  selectedDocId: string | null;
  selectedSubjectId: string | null;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  navigate: (page: NavPage, id?: string) => void;
  openExamWorkspace: (examId: string) => void;
  openDocument: (docId: string) => void;

  // Tasks
  toggleTask: (taskId: string) => void;
  addTask: (task: Omit<TaskItem, 'id' | 'completed'>) => void;
  deleteTask: (taskId: string) => void;

  // Exams
  addExam: (input: {
    name: string;
    subjectId: string;
    date: string;
    time: string;
    location: string;
    difficulty: ExamDifficulty;
    description: string;
    chapterTitles: string[];
  }) => string;
  deleteExam: (examId: string) => void;
  toggleExamChapter: (examId: string, chapterId: string) => void;
  setChapterConfidence: (examId: string, chapterId: string, confidence: ChapterConfidence) => void;
  addExamChapter: (examId: string, title: string, estimatedHours?: number) => void;
  deleteExamChapter: (examId: string, chapterId: string) => void;
  updateExamStudyNotes: (examId: string, notes: string) => void;

  // Documents
  addDocument: (input: {
    id?: string;
    title: string;
    subjectId: string;
    examId?: string;
    type: DocumentType;
    content: string;
    fileName?: string;
    fileSize?: string;
    fileSizeBytes?: number;
    mimeType?: string;
    storagePath?: string;
    downloadUrl?: string;
  }) => string;
  updateDocument: (docId: string, patch: Partial<StudyDocument>) => void;
  deleteDocument: (docId: string) => void;

  // Books
  addBook: (input: {
    title: string;
    author: string;
    subjectId: string;
    subjectName?: string;
    source: BookSource;
    libraryCallNumber?: string;
    readUntilDate: string;
    libraryReturnDate?: string;
    totalPages: number;
    currentPage: number;
    status: BookStatus;
    notes: string;
  }) => string;
  updateBook: (bookId: string, patch: Partial<StudyBook>) => void;
  deleteBook: (bookId: string) => void;

  // Subjects
  addSubject: (input: {
    code: string;
    name: string;
    instructor: string;
    room: string;
    credits: number;
    targetGrade: string;
    accent: SubjectAccent;
  }) => void;

  // Workspace Tiles
  addTile: (input: {
    title: string;
    type: TileType;
    tint: TileTint;
    column: 0 | 1 | 2;
    content: string;
    items?: string[];
  }) => void;
  updateTileContent: (tileId: string, content: string) => void;
  updateTileTitle: (tileId: string, title: string) => void;
  toggleTileItem: (tileId: string, itemId: string) => void;
  addTileItem: (tileId: string, text: string) => void;
  moveTile: (tileId: string, targetColumn: 0 | 1 | 2, targetOrder?: number) => void;
  deleteTile: (tileId: string) => void;

  // Flashcards
  addDeck: (input: { title: string; subjectId: string; examId?: string; description: string }) => string;
  addFlashcard: (deckId: string, front: string, back: string) => void;
  rateFlashcard: (deckId: string, cardId: string, mastery: CardMastery) => void;

  // Study Session Logging
  logStudySession: (minutes: number, label?: string) => void;

  // Notifications & Settings
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  completeOnboarding: (input: {
    name: string;
    university: string;
    semester: string;
    dailyGoalHours: number;
    avatarUrl?: string;
    targetExamLabel?: string;
    targetExamDate?: string;
  }) => void;
  resetDemoData: () => void;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  const [state, setState] = useState<WorkspaceState>(EMPTY_WORKSPACE);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [accountStatus, setAccountStatus] = useState<AccountStatus>('active');
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [activePage, setActivePage] = useState<NavPage>('home');
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-crisp');
    if (state.settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else if (state.settings.themeMode === 'crisp') {
      root.classList.add('theme-crisp');
    }
    root.setAttribute('data-accent', state.settings.accentColor || 'lavender');
  }, [state.settings.themeMode, state.settings.accentColor]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !user.emailVerified) {
      setState(EMPTY_WORKSPACE);
      setAccountStatus('active');
      setUserRole('student');
      setWorkspaceLoading(false);
      setActivePage('home');
      return;
    }

    let cancelled = false;
    let unsubWorkspace: (() => void) | undefined;

    setWorkspaceLoading(true);
    ensureUserAccountAndMigrate(user)
      .then((info) => {
        if (cancelled) return;
        setAccountStatus(info.accountStatus);
        setUserRole(info.role);
        unsubWorkspace = subscribeUserWorkspace(user.uid, {
          onSettings: (settings, status, role) => {
            setAccountStatus(status);
            setUserRole(role);
            setState((prev) => ({ ...prev, settings }));
            setWorkspaceLoading(false);
          },
          onSubjects: (subjects) => setState((prev) => ({ ...prev, subjects })),
          onExams: (exams) => setState((prev) => ({ ...prev, exams })),
          onTasks: (tasks) => setState((prev) => ({ ...prev, tasks })),
          onBooks: (books) => setState((prev) => ({ ...prev, books })),
          onDocuments: (documents) => setState((prev) => ({ ...prev, documents })),
          onDecks: (decks) => setState((prev) => ({ ...prev, decks })),
          onTiles: (tiles) => setState((prev) => ({ ...prev, tiles })),
          onWeeklyProgress: (weeklyProgress) =>
            setState((prev) => ({ ...prev, weeklyProgress })),
          onNotifications: (notifications) =>
            setState((prev) => ({ ...prev, notifications })),
        });
      })
      .catch((err) => {
        console.error('Workspace initialization failed:', err);
        if (!cancelled) setWorkspaceLoading(false);
      });

    return () => {
      cancelled = true;
      if (unsubWorkspace) unsubWorkspace();
    };
  }, [user, authLoading]);

  const uid = user && user.emailVerified ? user.uid : null;

  const pushStatsSnapshot = (nextState: WorkspaceState) => {
    if (!uid) return;
    const { stats, storageUsedBytes } = computeStatsAndStorage(nextState);
    void syncUserStats(uid, stats, storageUsedBytes);
  };

  const navigate = (page: NavPage, id?: string) => {
    setActivePage(page);
    if (page === 'exam-workspace' && id) {
      setSelectedExamId(id);
    } else if (page === 'documents' && id) {
      setSelectedDocId(id);
    } else if (page === 'subjects' && id) {
      setSelectedSubjectId(id);
    }
  };

  const openExamWorkspace = (examId: string) => {
    setSelectedExamId(examId);
    setActivePage('exam-workspace');
  };

  const openDocument = (docId: string) => {
    setSelectedDocId(docId);
    const existing = stateRef.current.documents.find((d) => d.id === docId);
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === docId ? { ...d, lastOpenedAt: 'Just now' } : d
      ),
    }));
    if (uid && existing) {
      void createOrUpdateDocument(uid, { ...existing, lastOpenedAt: 'Just now' }, true);
    }
    setActivePage('documents');
  };

  const toggleTask = (taskId: string) => {
    const existing = stateRef.current.tasks.find((t) => t.id === taskId);
    if (!existing) return;
    const updated = { ...existing, completed: !existing.completed };
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? updated : t)),
    }));
    if (uid) void createOrUpdateTask(uid, updated, true);
  };

  const addTask = (task: Omit<TaskItem, 'id' | 'completed'>) => {
    const id = sanitizeFirestoreId(`task-${Date.now()}`, 'task');
    const created: TaskItem = { ...task, id, completed: false };
    const nextState: WorkspaceState = {
      ...stateRef.current,
      tasks: [created, ...stateRef.current.tasks],
    };
    setState(nextState);
    if (uid) {
      void createOrUpdateTask(uid, created, false);
      pushStatsSnapshot(nextState);
    }
  };

  const deleteTask = (taskId: string) => {
    const nextState: WorkspaceState = {
      ...stateRef.current,
      tasks: stateRef.current.tasks.filter((t) => t.id !== taskId),
    };
    setState(nextState);
    if (uid) {
      void removeTaskDoc(uid, taskId);
      pushStatsSnapshot(nextState);
    }
  };

  const addExam: StudyContextValue['addExam'] = (input) => {
    const id = sanitizeFirestoreId(`exam-${Date.now()}`, 'exam');
    const newExam: Exam = {
      id,
      name: input.name.trim(),
      subjectId: input.subjectId,
      date: input.date,
      time: input.time || '09:00 - 11:30',
      location: input.location || 'Main Examination Hall',
      difficulty: input.difficulty,
      description: input.description.trim() || 'Comprehensive course assessment.',
      chapters: input.chapterTitles
        .map((c) => c.trim())
        .filter(Boolean)
        .map((title, idx) => ({
          id: `ch-${Date.now()}-${idx}`,
          title,
          estimatedHours: 2.5,
          completed: false,
          confidence: 'Medium',
        })),
      linkedDocIds: [],
      studyNotes: '',
    };
    const nextState: WorkspaceState = {
      ...stateRef.current,
      exams: [...stateRef.current.exams, newExam],
    };
    setState(nextState);
    if (uid) {
      void createOrUpdateExam(uid, newExam, false);
      pushStatsSnapshot(nextState);
    }
    return id;
  };

  const deleteExam = (examId: string) => {
    const nextState: WorkspaceState = {
      ...stateRef.current,
      exams: stateRef.current.exams.filter((e) => e.id !== examId),
    };
    setState(nextState);
    if (uid) {
      void removeExamDoc(uid, examId);
      pushStatsSnapshot(nextState);
    }
    if (selectedExamId === examId) {
      setActivePage('exams');
    }
  };

  const toggleExamChapter = (examId: string, chapterId: string) => {
    const target = stateRef.current.exams.find((ex) => ex.id === examId);
    if (!target) return;
    const updated: Exam = {
      ...target,
      chapters: target.chapters.map((ch) =>
        ch.id === chapterId ? { ...ch, completed: !ch.completed } : ch
      ),
    };
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) => (ex.id === examId ? updated : ex)),
    }));
    if (uid) void createOrUpdateExam(uid, updated, true);
  };

  const setChapterConfidence = (
    examId: string,
    chapterId: string,
    confidence: ChapterConfidence
  ) => {
    const target = stateRef.current.exams.find((ex) => ex.id === examId);
    if (!target) return;
    const updated: Exam = {
      ...target,
      chapters: target.chapters.map((ch) =>
        ch.id === chapterId ? { ...ch, confidence } : ch
      ),
    };
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) => (ex.id === examId ? updated : ex)),
    }));
    if (uid) void createOrUpdateExam(uid, updated, true);
  };

  const addExamChapter = (examId: string, title: string, estimatedHours = 2) => {
    const clean = title.trim();
    if (!clean) return;
    const target = stateRef.current.exams.find((ex) => ex.id === examId);
    if (!target) return;
    const updated: Exam = {
      ...target,
      chapters: [
        ...target.chapters,
        {
          id: `ch-${Date.now()}`,
          title: clean,
          estimatedHours,
          completed: false,
          confidence: 'Medium',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) => (ex.id === examId ? updated : ex)),
    }));
    if (uid) void createOrUpdateExam(uid, updated, true);
  };

  const deleteExamChapter = (examId: string, chapterId: string) => {
    const target = stateRef.current.exams.find((ex) => ex.id === examId);
    if (!target) return;
    const updated: Exam = {
      ...target,
      chapters: target.chapters.filter((ch) => ch.id !== chapterId),
    };
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) => (ex.id === examId ? updated : ex)),
    }));
    if (uid) void createOrUpdateExam(uid, updated, true);
  };

  const updateExamStudyNotes = (examId: string, notes: string) => {
    const target = stateRef.current.exams.find((ex) => ex.id === examId);
    if (!target) return;
    const updated: Exam = { ...target, studyNotes: notes };
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((ex) => (ex.id === examId ? updated : ex)),
    }));
    if (uid) void createOrUpdateExam(uid, updated, true);
  };

  const addDocument: StudyContextValue['addDocument'] = (input) => {
    const id = sanitizeFirestoreId(input.id || `doc-${Date.now()}`, 'doc');
    const newDoc: StudyDocument = {
      id,
      title: input.title.trim() || 'Untitled Note',
      subjectId: input.subjectId,
      examId: input.examId,
      type: input.type,
      content: input.content,
      fileName: input.fileName,
      fileSize: input.fileSize,
      fileSizeBytes: input.fileSizeBytes,
      mimeType: input.mimeType,
      storagePath: input.storagePath,
      downloadUrl: input.downloadUrl,
      updatedAt: `${TODAY_ISO} · Just now`,
      lastOpenedAt: 'Just now',
      starred: false,
    };

    const linkedExam = input.examId
      ? stateRef.current.exams.find((ex) => ex.id === input.examId)
      : undefined;
    const updatedExam = linkedExam
      ? { ...linkedExam, linkedDocIds: [...linkedExam.linkedDocIds, id] }
      : undefined;

    const nextState: WorkspaceState = {
      ...stateRef.current,
      documents: [newDoc, ...stateRef.current.documents],
      exams: updatedExam
        ? stateRef.current.exams.map((ex) => (ex.id === updatedExam.id ? updatedExam : ex))
        : stateRef.current.exams,
    };
    setState(nextState);

    if (uid) {
      void createOrUpdateDocument(uid, newDoc, false);
      if (updatedExam) void createOrUpdateExam(uid, updatedExam, true);
      pushStatsSnapshot(nextState);
    }
    return id;
  };

  const updateDocument = (docId: string, patch: Partial<StudyDocument>) => {
    const existing = stateRef.current.documents.find((d) => d.id === docId);
    if (!existing) return;
    const updated: StudyDocument = {
      ...existing,
      ...patch,
      updatedAt: `${TODAY_ISO} · Edited`,
    };
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((doc) => (doc.id === docId ? updated : doc)),
    }));
    if (uid) void createOrUpdateDocument(uid, updated, true);
  };

  const deleteDocument = (docId: string) => {
    const existing = stateRef.current.documents.find((d) => d.id === docId);
    const nextState: WorkspaceState = {
      ...stateRef.current,
      documents: stateRef.current.documents.filter((d) => d.id !== docId),
    };
    setState(nextState);
    if (uid) {
      void removeDocumentDoc(uid, docId);
      if (existing?.storagePath) void deleteCloudFile(existing.storagePath);
      pushStatsSnapshot(nextState);
    }
  };

  const addBook: StudyContextValue['addBook'] = (input) => {
    const id = sanitizeFirestoreId(`book-${Date.now()}`, 'book');
    const totalPages = Math.max(0, Number(input.totalPages) || 0);
    const currentPage = Math.max(
      0,
      Math.min(totalPages > 0 ? totalPages : Infinity, Number(input.currentPage) || 0)
    );
    const newBook: StudyBook = {
      id,
      title: input.title.trim() || 'Untitled Book',
      author: input.author.trim(),
      subjectId: input.subjectId,
      subjectName: input.subjectName?.trim() || '',
      source: input.source,
      libraryCallNumber: input.libraryCallNumber?.trim() || '',
      readUntilDate: input.readUntilDate,
      libraryReturnDate: input.libraryReturnDate || '',
      totalPages,
      currentPage,
      status: input.status,
      notes: input.notes.trim(),
    };
    const nextState: WorkspaceState = {
      ...stateRef.current,
      books: [newBook, ...stateRef.current.books],
    };
    setState(nextState);
    if (uid) {
      void createOrUpdateBook(uid, newBook, false);
      pushStatsSnapshot(nextState);
    }
    return id;
  };

  const updateBook = (bookId: string, patch: Partial<StudyBook>) => {
    const existing = stateRef.current.books.find((b) => b.id === bookId);
    if (!existing) return;
    const updated: StudyBook = { ...existing, ...patch };
    setState((prev) => ({
      ...prev,
      books: prev.books.map((book) => (book.id === bookId ? updated : book)),
    }));
    if (uid) void createOrUpdateBook(uid, updated, true);
  };

  const deleteBook = (bookId: string) => {
    const nextState: WorkspaceState = {
      ...stateRef.current,
      books: stateRef.current.books.filter((b) => b.id !== bookId),
    };
    setState(nextState);
    if (uid) {
      void removeBookDoc(uid, bookId);
      pushStatsSnapshot(nextState);
    }
  };

  const addSubject: StudyContextValue['addSubject'] = (input) => {
    const id = sanitizeFirestoreId(`subj-${Date.now()}`, 'subj');
    const newSub: Subject = {
      id,
      code: input.code.toUpperCase(),
      name: input.name,
      instructor: input.instructor,
      room: input.room || 'TBA',
      credits: input.credits,
      targetGrade: input.targetGrade,
      accent: input.accent,
      syllabusProgress: 15,
    };
    const nextState: WorkspaceState = {
      ...stateRef.current,
      subjects: [...stateRef.current.subjects, newSub],
    };
    setState(nextState);
    if (uid) {
      void createOrUpdateSubject(uid, newSub, false);
      pushStatsSnapshot(nextState);
    }
  };

  const addTile: StudyContextValue['addTile'] = (input) => {
    const id = sanitizeFirestoreId(`tile-${Date.now()}`, 'tile');
    const colTiles = stateRef.current.tiles.filter((t) => t.column === input.column);
    const newTile: WorkspaceTile = {
      id,
      column: input.column,
      order: colTiles.length,
      title: input.title.trim() || 'Untitled Block',
      type: input.type,
      tint: input.tint,
      content: input.content,
      items:
        input.type === 'checklist'
          ? (input.items?.length ? input.items : ['First item']).map((text, idx) => ({
              id: `ti-${Date.now()}-${idx}`,
              text,
              done: false,
            }))
          : undefined,
    };
    const nextState: WorkspaceState = {
      ...stateRef.current,
      tiles: [...stateRef.current.tiles, newTile],
    };
    setState(nextState);
    if (uid) {
      void createOrUpdateTile(uid, newTile, false);
      pushStatsSnapshot(nextState);
    }
  };

  const updateTileContent = (tileId: string, content: string) => {
    const existing = stateRef.current.tiles.find((t) => t.id === tileId);
    if (!existing) return;
    const updated = { ...existing, content };
    setState((prev) => ({
      ...prev,
      tiles: prev.tiles.map((t) => (t.id === tileId ? updated : t)),
    }));
    if (uid) void createOrUpdateTile(uid, updated, true);
  };

  const updateTileTitle = (tileId: string, title: string) => {
    const existing = stateRef.current.tiles.find((t) => t.id === tileId);
    if (!existing) return;
    const updated = { ...existing, title };
    setState((prev) => ({
      ...prev,
      tiles: prev.tiles.map((t) => (t.id === tileId ? updated : t)),
    }));
    if (uid) void createOrUpdateTile(uid, updated, true);
  };

  const toggleTileItem = (tileId: string, itemId: string) => {
    const existing = stateRef.current.tiles.find((t) => t.id === tileId);
    if (!existing) return;
    const updated: WorkspaceTile = {
      ...existing,
      items: existing.items?.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      ),
    };
    setState((prev) => ({
      ...prev,
      tiles: prev.tiles.map((t) => (t.id === tileId ? updated : t)),
    }));
    if (uid) void createOrUpdateTile(uid, updated, true);
  };

  const addTileItem = (tileId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const existing = stateRef.current.tiles.find((t) => t.id === tileId);
    if (!existing) return;
    const updated: WorkspaceTile = {
      ...existing,
      items: [...(existing.items ?? []), { id: `ti-${Date.now()}`, text: clean, done: false }],
    };
    setState((prev) => ({
      ...prev,
      tiles: prev.tiles.map((t) => (t.id === tileId ? updated : t)),
    }));
    if (uid) void createOrUpdateTile(uid, updated, true);
  };

  const moveTile = (tileId: string, targetColumn: 0 | 1 | 2, targetOrder?: number) => {
    const moving = stateRef.current.tiles.find((t) => t.id === tileId);
    if (!moving) return;
    const others = stateRef.current.tiles.filter((t) => t.id !== tileId);
    const colTiles = others
      .filter((t) => t.column === targetColumn)
      .sort((a, b) => a.order - b.order);
    const insertIdx =
      targetOrder !== undefined
        ? Math.max(0, Math.min(targetOrder, colTiles.length))
        : colTiles.length;
    colTiles.splice(insertIdx, 0, { ...moving, column: targetColumn });
    const reindexedCol = colTiles.map((t, idx) => ({ ...t, order: idx }));
    const untouched = others.filter((t) => t.column !== targetColumn);
    setState((prev) => ({ ...prev, tiles: [...untouched, ...reindexedCol] }));
    if (uid) {
      for (const tile of reindexedCol) {
        void createOrUpdateTile(uid, tile, true);
      }
    }
  };

  const deleteTile = (tileId: string) => {
    const nextState: WorkspaceState = {
      ...stateRef.current,
      tiles: stateRef.current.tiles.filter((t) => t.id !== tileId),
    };
    setState(nextState);
    if (uid) {
      void removeTileDoc(uid, tileId);
      pushStatsSnapshot(nextState);
    }
  };

  const addDeck: StudyContextValue['addDeck'] = (input) => {
    const id = sanitizeFirestoreId(`deck-${Date.now()}`, 'deck');
    const newDeck: FlashcardDeck = {
      id,
      title: input.title.trim(),
      subjectId: input.subjectId,
      examId: input.examId,
      description: input.description.trim() || 'Custom revision flashcard deck.',
      cards: [],
    };
    const nextState: WorkspaceState = {
      ...stateRef.current,
      decks: [newDeck, ...stateRef.current.decks],
    };
    setState(nextState);
    if (uid) {
      void createOrUpdateDeck(uid, newDeck, false);
      pushStatsSnapshot(nextState);
    }
    return id;
  };

  const addFlashcard = (deckId: string, front: string, back: string) => {
    if (!front.trim() || !back.trim()) return;
    const existing = stateRef.current.decks.find((d) => d.id === deckId);
    if (!existing) return;
    const updated: FlashcardDeck = {
      ...existing,
      cards: [
        ...existing.cards,
        {
          id: `fc-${Date.now()}`,
          front: front.trim(),
          back: back.trim(),
          mastery: 'New',
          reviews: 0,
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((d) => (d.id === deckId ? updated : d)),
    }));
    if (uid) void createOrUpdateDeck(uid, updated, true);
  };

  const rateFlashcard = (deckId: string, cardId: string, mastery: CardMastery) => {
    const existing = stateRef.current.decks.find((d) => d.id === deckId);
    if (!existing) return;
    const updated: FlashcardDeck = {
      ...existing,
      cards: existing.cards.map((c) =>
        c.id === cardId ? { ...c, mastery, reviews: c.reviews + 1 } : c
      ),
    };
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((d) => (d.id === deckId ? updated : d)),
    }));
    if (uid) void createOrUpdateDeck(uid, updated, true);
  };

  const logStudySession = (minutes: number, label?: string) => {
    const hoursDelta = Number((minutes / 60).toFixed(2));
    const currentProgress = stateRef.current.weeklyProgress;
    const lastIdx = currentProgress.length - 1;
    const updatedPoint =
      lastIdx >= 0
        ? {
            ...currentProgress[lastIdx],
            hours: Number((currentProgress[lastIdx].hours + hoursDelta).toFixed(1)),
            sessions: currentProgress[lastIdx].sessions + 1,
          }
        : null;

    const notif: NotificationItem = {
      id: sanitizeFirestoreId(`notif-${Date.now()}`, 'notif'),
      title: `Study session logged (${minutes} min)`,
      detail: label || 'Added to your weekly focus progress.',
      time: 'Just now',
      read: false,
      targetPage: 'statistics',
    };

    const nextStreak = Math.max(1, stateRef.current.settings.studyStreakDays);

    setState((prev) => ({
      ...prev,
      weeklyProgress: prev.weeklyProgress.map((pt, idx) =>
        idx === prev.weeklyProgress.length - 1 && updatedPoint ? updatedPoint : pt
      ),
      notifications: [notif, ...prev.notifications],
      settings: {
        ...prev.settings,
        studyStreakDays: nextStreak,
      },
    }));

    if (uid) {
      if (updatedPoint) void upsertWeeklyPoint(uid, updatedPoint);
      void createNotificationDoc(uid, notif);
      void syncUserSettingsPatch(uid, { studyStreakDays: nextStreak });
    }
  };

  const markAllNotificationsRead = () => {
    const unread = stateRef.current.notifications.filter((n) => !n.read);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    if (uid) {
      for (const n of unread) {
        void markNotificationReadDoc(uid, n.id);
      }
    }
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    if (uid) void markNotificationReadDoc(uid, id);
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    if (uid) void syncUserSettingsPatch(uid, patch);
  };

  const completeOnboarding: StudyContextValue['completeOnboarding'] = (input) => {
    const patch: Partial<UserSettings> = {
      onboardingCompleted: true,
      name: input.name.trim(),
      avatarUrl: input.avatarUrl ?? stateRef.current.settings.avatarUrl ?? '',
      university: input.university.trim(),
      semester: input.semester.trim() || 'Current Term',
      dailyGoalHours: input.dailyGoalHours,
      targetExamLabel: input.targetExamLabel?.trim() || '',
      targetExamDate: input.targetExamDate || '',
    };
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
    if (uid) void syncUserSettingsPatch(uid, patch);
  };

  const resetDemoData = () => {
    const current = stateRef.current;
    const docPaths = current.documents
      .map((d) => d.storagePath)
      .filter((p): p is string => Boolean(p));

    setState(EMPTY_WORKSPACE);
    setActivePage('home');

    if (uid) {
      for (const p of docPaths) {
        void deleteCloudFile(p);
      }
      void clearAllUserWorkspaceData(uid, {
        subjects: current.subjects.map((s) => s.id),
        exams: current.exams.map((e) => e.id),
        tasks: current.tasks.map((t) => t.id),
        books: current.books.map((b) => b.id),
        documents: current.documents.map((d) => d.id),
        decks: current.decks.map((d) => d.id),
        tiles: current.tiles.map((t) => t.id),
        notifications: current.notifications.map((n) => n.id),
      });
    }
  };

  return (
    <StudyContext.Provider
      value={{
        ...state,
        workspaceLoading,
        accountStatus,
        userRole,
        activePage,
        selectedExamId,
        selectedDocId,
        selectedSubjectId,
        sidebarCollapsed,
        setSidebarCollapsed,
        navigate,
        openExamWorkspace,
        openDocument,
        toggleTask,
        addTask,
        deleteTask,
        addExam,
        deleteExam,
        toggleExamChapter,
        setChapterConfidence,
        addExamChapter,
        deleteExamChapter,
        updateExamStudyNotes,
        addDocument,
        updateDocument,
        deleteDocument,
        addBook,
        updateBook,
        deleteBook,
        addSubject,
        addTile,
        updateTileContent,
        updateTileTitle,
        toggleTileItem,
        addTileItem,
        moveTile,
        deleteTile,
        addDeck,
        addFlashcard,
        rateFlashcard,
        logStudySession,
        markAllNotificationsRead,
        markNotificationRead,
        updateSettings,
        completeOnboarding,
        resetDemoData,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
