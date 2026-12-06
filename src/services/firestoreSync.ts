import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_SETTINGS, INITIAL_WEEKLY_PROGRESS, TODAY_ISO } from '../data/initialData';
import { db, handleFirestoreError, OperationType, ROOT_ADMIN_EMAIL } from '../firebase';
import {
  AccountStatus,
  AdminUserRecord,
  DailyStudyPoint,
  Exam,
  FlashcardDeck,
  NotificationItem,
  StudyBook,
  StudyDocument,
  Subject,
  TaskItem,
  UserRole,
  UserSettings,
  UserWorkspaceStats,
  WorkspaceTile,
} from '../types/study';

const LEGACY_STORAGE_KEY = 'studyspace_state_v3';

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

function toTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function checkIsAdminUser(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email === ROOT_ADMIN_EMAIL) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

function buildUserAccountCreatePayload(
  user: User,
  settingsOverride?: Partial<UserSettings>,
  statsOverride?: UserWorkspaceStats,
  storageBytes = 0
) {
  const isRoot = user.emailVerified && user.email === ROOT_ADMIN_EMAIL;
  const merged: UserSettings = {
    ...INITIAL_SETTINGS,
    ...(settingsOverride ?? {}),
    name: clampString(
      settingsOverride?.name || user.displayName || user.email?.split('@')[0] || 'Student',
      120
    ),
    email: clampString(user.email || settingsOverride?.email || '', 254),
    avatarUrl: clampString(settingsOverride?.avatarUrl || user.photoURL || '', 200000),
  };

  return {
    uid: user.uid,
    email: clampString(user.email || '', 254),
    role: (isRoot ? 'admin' : 'student') as UserRole,
    accountStatus: 'active' as AccountStatus,
    onboardingCompleted: Boolean(merged.onboardingCompleted),
    name: merged.name,
    avatarUrl: merged.avatarUrl || '',
    university: clampString(merged.university, 160),
    semester: clampString(merged.semester, 80),
    dailyGoalHours: Math.min(16, Math.max(0.5, Number(merged.dailyGoalHours) || 2)),
    pomodoroMinutes: Math.min(180, Math.max(5, Math.round(Number(merged.pomodoroMinutes) || 45))),
    breakMinutes: Math.min(60, Math.max(1, Math.round(Number(merged.breakMinutes) || 10))),
    themeMode: merged.themeMode || 'warm',
    accentColor: merged.accentColor || 'lavender',
    studyStreakDays: Math.max(0, Math.round(Number(merged.studyStreakDays) || 0)),
    targetExamDate: clampString(merged.targetExamDate || '', 20),
    targetExamLabel: clampString(merged.targetExamLabel || '', 120),
    homeCoverUrl: clampString(merged.homeCoverUrl || '', 400000),
    homeCoverPosition: merged.homeCoverPosition || 'center',
    homeTagline: clampString(merged.homeTagline || '', 160),
    storageUsedBytes: Math.max(0, Math.round(storageBytes)),
    stats: statsOverride ?? {
      subjects: 0,
      exams: 0,
      tasks: 0,
      books: 0,
      documents: 0,
      flashcards: 0,
      tiles: 0,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  };
}

export async function ensureUserAccountAndMigrate(user: User): Promise<{
  accountStatus: AccountStatus;
  role: UserRole;
}> {
  const userRef = doc(db, 'users', user.uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }

  if (snap.exists()) {
    const data = snap.data();
    try {
      await updateDoc(userRef, {
        lastActiveAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-critical if user is suspended
    }
    return {
      accountStatus: (data.accountStatus as AccountStatus) || 'active',
      role: (data.role as UserRole) || 'student',
    };
  }

  // First login: check if localStorage has pre-existing prototype workspace data to preserve
  let legacy: Partial<{
    subjects: Subject[];
    exams: Exam[];
    tasks: TaskItem[];
    books: StudyBook[];
    documents: StudyDocument[];
    decks: FlashcardDeck[];
    tiles: WorkspaceTile[];
    weeklyProgress: DailyStudyPoint[];
    notifications: NotificationItem[];
    settings: UserSettings;
  }> | null = null;

  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      legacy = JSON.parse(raw);
    }
  } catch {
    legacy = null;
  }

  const subjects = Array.isArray(legacy?.subjects) ? legacy.subjects : [];
  const exams = Array.isArray(legacy?.exams) ? legacy.exams : [];
  const tasks = Array.isArray(legacy?.tasks) ? legacy.tasks : [];
  const books = Array.isArray(legacy?.books) ? legacy.books : [];
  const documents = Array.isArray(legacy?.documents) ? legacy.documents : [];
  const decks = Array.isArray(legacy?.decks) ? legacy.decks : [];
  const tiles = Array.isArray(legacy?.tiles) ? legacy.tiles : [];
  const weeklyProgress =
    Array.isArray(legacy?.weeklyProgress) && legacy.weeklyProgress.length > 0
      ? legacy.weeklyProgress
      : INITIAL_WEEKLY_PROGRESS;
  const notifications = Array.isArray(legacy?.notifications) ? legacy.notifications : [];

  const stats: UserWorkspaceStats = {
    subjects: subjects.length,
    exams: exams.length,
    tasks: tasks.length,
    books: books.length,
    documents: documents.length,
    flashcards: decks.length,
    tiles: tiles.length,
  };

  const userPayload = buildUserAccountCreatePayload(user, legacy?.settings, stats, 0);

  try {
    await setDoc(userRef, userPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
  }

  // Seed weeklyProgress + any existing local data in clean batches
  const ops: Array<() => Promise<void>> = [];
  let batch = writeBatch(db);
  let count = 0;

  const commitBatchIfNeeded = async (force = false) => {
    if (count >= 400 || (force && count > 0)) {
      const currentBatch = batch;
      batch = writeBatch(db);
      count = 0;
      ops.push(() => currentBatch.commit());
    }
  };

  for (const s of subjects) {
    const id = sanitizeFirestoreId(s.id, 'subj');
    batch.set(doc(db, 'users', user.uid, 'subjects', id), toSubjectDoc(user.uid, { ...s, id }));
    count++;
    await commitBatchIfNeeded();
  }
  for (const ex of exams) {
    const id = sanitizeFirestoreId(ex.id, 'exam');
    batch.set(doc(db, 'users', user.uid, 'exams', id), toExamDoc(user.uid, { ...ex, id }));
    count++;
    await commitBatchIfNeeded();
  }
  for (const t of tasks) {
    const id = sanitizeFirestoreId(t.id, 'task');
    batch.set(doc(db, 'users', user.uid, 'tasks', id), toTaskDoc(user.uid, { ...t, id }));
    count++;
    await commitBatchIfNeeded();
  }
  for (const b of books) {
    const id = sanitizeFirestoreId(b.id, 'book');
    batch.set(doc(db, 'users', user.uid, 'books', id), toBookDoc(user.uid, { ...b, id }));
    count++;
    await commitBatchIfNeeded();
  }
  for (const d of documents) {
    const id = sanitizeFirestoreId(d.id, 'doc');
    batch.set(doc(db, 'users', user.uid, 'documents', id), toDocumentDoc(user.uid, { ...d, id }));
    count++;
    await commitBatchIfNeeded();
  }
  for (const deck of decks) {
    const id = sanitizeFirestoreId(deck.id, 'deck');
    batch.set(doc(db, 'users', user.uid, 'flashcards', id), toDeckDoc(user.uid, { ...deck, id }));
    count++;
    await commitBatchIfNeeded();
  }
  for (const tile of tiles) {
    const id = sanitizeFirestoreId(tile.id, 'tile');
    batch.set(doc(db, 'users', user.uid, 'workspaceTiles', id), toTileDoc(user.uid, { ...tile, id }));
    count++;
    await commitBatchIfNeeded();
  }
  for (const wp of weeklyProgress) {
    const dateId = sanitizeFirestoreId(wp.date, 'day');
    batch.set(doc(db, 'users', user.uid, 'weeklyProgress', dateId), {
      day: clampString(wp.day, 16),
      date: dateId,
      ownerId: user.uid,
      hours: Math.min(24, Math.max(0, Number(wp.hours) || 0)),
      sessions: Math.max(0, Math.round(Number(wp.sessions) || 0)),
      updatedAt: serverTimestamp(),
    });
    count++;
    await commitBatchIfNeeded();
  }
  for (const n of notifications) {
    const id = sanitizeFirestoreId(n.id, 'notif');
    batch.set(doc(db, 'users', user.uid, 'notifications', id), {
      id,
      ownerId: user.uid,
      title: clampString(n.title, 160),
      detail: clampString(n.detail, 400),
      time: clampString(n.time, 60),
      read: Boolean(n.read),
      ...(n.targetPage ? { targetPage: clampString(n.targetPage, 40) } : {}),
      ...(n.targetId ? { targetId: clampString(n.targetId, 128) } : {}),
      createdAt: serverTimestamp(),
    });
    count++;
    await commitBatchIfNeeded();
  }

  await commitBatchIfNeeded(true);
  try {
    for (const run of ops) {
      await run();
    }
    if (legacy) {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  return {
    accountStatus: userPayload.accountStatus,
    role: userPayload.role,
  };
}

// --- Serializers matching firestore.rules ---
function toSubjectDoc(uid: string, s: Subject, isUpdate = false) {
  return {
    id: sanitizeFirestoreId(s.id, 'subj'),
    ownerId: uid,
    code: clampString(s.code || 'SUBJ', 32),
    name: clampString(s.name || 'Untitled Subject', 160),
    instructor: clampString(s.instructor || '', 120),
    room: clampString(s.room || '', 80),
    credits: Math.min(30, Math.max(0, Number(s.credits) || 0)),
    targetGrade: clampString(s.targetGrade || '', 24),
    accent: s.accent || 'lavender',
    syllabusProgress: Math.min(100, Math.max(0, Number(s.syllabusProgress) || 0)),
    ...(isUpdate ? {} : { createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp(),
  };
}

function toExamDoc(uid: string, ex: Exam, isUpdate = false) {
  return {
    id: sanitizeFirestoreId(ex.id, 'exam'),
    ownerId: uid,
    name: clampString(ex.name || 'Untitled Exam', 180),
    subjectId: clampString(ex.subjectId || '', 128),
    date: clampString(ex.date || TODAY_ISO, 20),
    time: clampString(ex.time || '', 40),
    location: clampString(ex.location || '', 120),
    difficulty: ex.difficulty || 'Standard',
    description: clampString(ex.description || '', 2000),
    chapters: (ex.chapters || []).slice(0, 100),
    linkedDocIds: (ex.linkedDocIds || []).slice(0, 50),
    studyNotes: clampString(ex.studyNotes || '', 20000),
    ...(isUpdate ? {} : { createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp(),
  };
}

function toTaskDoc(uid: string, t: TaskItem, isUpdate = false) {
  return {
    id: sanitizeFirestoreId(t.id, 'task'),
    ownerId: uid,
    title: clampString(t.title || 'Untitled Task', 240),
    subjectId: clampString(t.subjectId || '', 128),
    ...(t.examId ? { examId: clampString(t.examId, 128) } : {}),
    date: clampString(t.date || TODAY_ISO, 20),
    timeBlock: clampString(t.timeBlock || '09:00 - 10:00', 40),
    durationMin: Math.min(720, Math.max(1, Math.round(Number(t.durationMin) || 30))),
    type: t.type || 'Revision',
    completed: Boolean(t.completed),
    ...(isUpdate ? {} : { createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp(),
  };
}

function toBookDoc(uid: string, b: StudyBook, isUpdate = false) {
  return {
    id: sanitizeFirestoreId(b.id, 'book'),
    ownerId: uid,
    title: clampString(b.title || 'Untitled Book', 240),
    author: clampString(b.author || '', 160),
    subjectId: clampString(b.subjectId || '', 128),
    ...(b.subjectName ? { subjectName: clampString(b.subjectName, 120) } : {}),
    source: b.source || 'Library',
    ...(b.libraryCallNumber
      ? { libraryCallNumber: clampString(b.libraryCallNumber, 120) }
      : {}),
    readUntilDate: clampString(b.readUntilDate || TODAY_ISO, 20),
    ...(b.libraryReturnDate
      ? { libraryReturnDate: clampString(b.libraryReturnDate, 20) }
      : {}),
    totalPages: Math.min(50000, Math.max(0, Math.round(Number(b.totalPages) || 0))),
    currentPage: Math.min(50000, Math.max(0, Math.round(Number(b.currentPage) || 0))),
    status: b.status || 'Reading',
    notes: clampString(b.notes || '', 4000),
    ...(isUpdate ? {} : { createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp(),
  };
}

function toDocumentDoc(uid: string, d: StudyDocument, isUpdate = false) {
  return {
    id: sanitizeFirestoreId(d.id, 'doc'),
    ownerId: uid,
    title: clampString(d.title || 'Untitled Note', 240),
    subjectId: clampString(d.subjectId || '', 128),
    ...(d.examId ? { examId: clampString(d.examId, 128) } : {}),
    type: d.type || 'Note',
    content: clampString(d.content || '', 100000),
    ...(d.fileName ? { fileName: clampString(d.fileName, 260) } : {}),
    ...(d.fileSize ? { fileSize: clampString(d.fileSize, 40) } : {}),
    ...(typeof d.fileSizeBytes === 'number'
      ? { fileSizeBytes: Math.max(0, Math.round(d.fileSizeBytes)) }
      : {}),
    ...(d.mimeType ? { mimeType: clampString(d.mimeType, 120) } : {}),
    ...(d.storagePath ? { storagePath: clampString(d.storagePath, 512) } : {}),
    ...(d.downloadUrl ? { downloadUrl: clampString(d.downloadUrl, 2000) } : {}),
    updatedAtLabel: clampString(d.updatedAt || `${TODAY_ISO} · Edited`, 80),
    lastOpenedAt: clampString(d.lastOpenedAt || 'Just now', 80),
    starred: Boolean(d.starred),
    ...(isUpdate ? {} : { createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp(),
  };
}

function toDeckDoc(uid: string, deck: FlashcardDeck, isUpdate = false) {
  return {
    id: sanitizeFirestoreId(deck.id, 'deck'),
    ownerId: uid,
    title: clampString(deck.title || 'Untitled Deck', 200),
    subjectId: clampString(deck.subjectId || '', 128),
    ...(deck.examId ? { examId: clampString(deck.examId, 128) } : {}),
    description: clampString(deck.description || '', 1000),
    cards: (deck.cards || []).slice(0, 500),
    ...(isUpdate ? {} : { createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp(),
  };
}

function toTileDoc(uid: string, tile: WorkspaceTile, isUpdate = false) {
  return {
    id: sanitizeFirestoreId(tile.id, 'tile'),
    ownerId: uid,
    column: Math.min(2, Math.max(0, Math.round(Number(tile.column) || 0))),
    order: Math.min(500, Math.max(0, Math.round(Number(tile.order) || 0))),
    title: clampString(tile.title || 'Untitled Block', 180),
    type: tile.type || 'note',
    tint: tile.tint || 'white',
    ...(tile.subjectId ? { subjectId: clampString(tile.subjectId, 128) } : {}),
    ...(tile.examId ? { examId: clampString(tile.examId, 128) } : {}),
    content: clampString(tile.content || '', 8000),
    ...(tile.items ? { items: tile.items.slice(0, 100) } : {}),
    ...(isUpdate ? {} : { createdAt: serverTimestamp() }),
    updatedAt: serverTimestamp(),
  };
}

// --- Real-Time Workspace Subscriptions ---
export interface WorkspaceSubscriptionHandlers {
  onSettings: (settings: UserSettings, accountStatus: AccountStatus, role: UserRole) => void;
  onSubjects: (subjects: Subject[]) => void;
  onExams: (exams: Exam[]) => void;
  onTasks: (tasks: TaskItem[]) => void;
  onBooks: (books: StudyBook[]) => void;
  onDocuments: (docs: StudyDocument[]) => void;
  onDecks: (decks: FlashcardDeck[]) => void;
  onTiles: (tiles: WorkspaceTile[]) => void;
  onWeeklyProgress: (points: DailyStudyPoint[]) => void;
  onNotifications: (items: NotificationItem[]) => void;
}

export function subscribeUserWorkspace(
  uid: string,
  handlers: WorkspaceSubscriptionHandlers
): () => void {
  const unsubs: Array<() => void> = [];

  // User profile & settings
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        handlers.onSettings(
          {
            onboardingCompleted: Boolean(d.onboardingCompleted),
            name: d.name || '',
            avatarUrl: d.avatarUrl || '',
            email: d.email || '',
            university: d.university || '',
            semester: d.semester || '',
            dailyGoalHours: Number(d.dailyGoalHours) || 2,
            pomodoroMinutes: Number(d.pomodoroMinutes) || 45,
            breakMinutes: Number(d.breakMinutes) || 10,
            themeMode: d.themeMode || 'warm',
            accentColor: d.accentColor || 'lavender',
            studyStreakDays: Number(d.studyStreakDays) || 0,
            targetExamDate: d.targetExamDate || '',
            targetExamLabel: d.targetExamLabel || '',
            homeCoverUrl: d.homeCoverUrl || '',
            homeCoverPosition: d.homeCoverPosition || 'center',
            homeTagline: d.homeTagline || '',
          },
          (d.accountStatus as AccountStatus) || 'active',
          (d.role as UserRole) || 'student'
        );
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    )
  );

  const subQuery = (sub: string) =>
    query(collection(db, 'users', uid, sub), where('ownerId', '==', uid));

  unsubs.push(
    onSnapshot(
      subQuery('subjects'),
      (snap) => {
        handlers.onSubjects(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              code: data.code || '',
              name: data.name || '',
              instructor: data.instructor || '',
              room: data.room || '',
              credits: Number(data.credits) || 0,
              targetGrade: data.targetGrade || '',
              accent: data.accent || 'lavender',
              syllabusProgress: Number(data.syllabusProgress) || 0,
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/subjects`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('exams'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: data.name || '',
              subjectId: data.subjectId || '',
              date: data.date || TODAY_ISO,
              time: data.time || '',
              location: data.location || '',
              difficulty: data.difficulty || 'Standard',
              description: data.description || '',
              chapters: Array.isArray(data.chapters) ? data.chapters : [],
              linkedDocIds: Array.isArray(data.linkedDocIds) ? data.linkedDocIds : [],
              studyNotes: data.studyNotes || '',
              _createdMs: toTimestampMs(data.createdAt),
            };
          })
          .sort((a, b) => b._createdMs - a._createdMs)
          .map(({ _createdMs: _unused, ...rest }) => rest);
        handlers.onExams(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/exams`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('tasks'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title || '',
              subjectId: data.subjectId || '',
              examId: data.examId || undefined,
              date: data.date || TODAY_ISO,
              timeBlock: data.timeBlock || '',
              durationMin: Number(data.durationMin) || 30,
              type: data.type || 'Revision',
              completed: Boolean(data.completed),
              _createdMs: toTimestampMs(data.createdAt),
            };
          })
          .sort((a, b) => b._createdMs - a._createdMs)
          .map(({ _createdMs: _unused, ...rest }) => rest);
        handlers.onTasks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/tasks`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('books'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title || '',
              author: data.author || '',
              subjectId: data.subjectId || '',
              subjectName: data.subjectName || undefined,
              source: data.source || 'Library',
              libraryCallNumber: data.libraryCallNumber || undefined,
              readUntilDate: data.readUntilDate || TODAY_ISO,
              libraryReturnDate: data.libraryReturnDate || undefined,
              totalPages: Number(data.totalPages) || 0,
              currentPage: Number(data.currentPage) || 0,
              status: data.status || 'Reading',
              notes: data.notes || '',
              _createdMs: toTimestampMs(data.createdAt),
            };
          })
          .sort((a, b) => b._createdMs - a._createdMs)
          .map(({ _createdMs: _unused, ...rest }) => rest);
        handlers.onBooks(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/books`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('documents'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title || '',
              subjectId: data.subjectId || '',
              examId: data.examId || undefined,
              type: data.type || 'Note',
              content: data.content || '',
              fileName: data.fileName || undefined,
              fileSize: data.fileSize || undefined,
              fileSizeBytes:
                typeof data.fileSizeBytes === 'number' ? data.fileSizeBytes : undefined,
              mimeType: data.mimeType || undefined,
              storagePath: data.storagePath || undefined,
              downloadUrl: data.downloadUrl || undefined,
              updatedAt: data.updatedAtLabel || TODAY_ISO,
              lastOpenedAt: data.lastOpenedAt || 'Just now',
              starred: Boolean(data.starred),
              _updatedMs: toTimestampMs(data.updatedAt),
            };
          })
          .sort((a, b) => b._updatedMs - a._updatedMs)
          .map(({ _updatedMs: _unused, ...rest }) => rest);
        handlers.onDocuments(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/documents`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('flashcards'),
      (snap) => {
        handlers.onDecks(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title || '',
              subjectId: data.subjectId || '',
              examId: data.examId || undefined,
              description: data.description || '',
              cards: Array.isArray(data.cards) ? data.cards : [],
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/flashcards`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('workspaceTiles'),
      (snap) => {
        handlers.onTiles(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              column: (data.column ?? 0) as 0 | 1 | 2,
              order: Number(data.order) || 0,
              title: data.title || '',
              type: data.type || 'note',
              tint: data.tint || 'white',
              subjectId: data.subjectId || undefined,
              examId: data.examId || undefined,
              content: data.content || '',
              items: Array.isArray(data.items) ? data.items : undefined,
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/workspaceTiles`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('weeklyProgress'),
      (snap) => {
        const points = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              day: data.day || '',
              date: data.date || d.id,
              hours: Number(data.hours) || 0,
              sessions: Number(data.sessions) || 0,
            };
          })
          .sort((a, b) => a.date.localeCompare(b.date));
        handlers.onWeeklyProgress(points.length > 0 ? points : INITIAL_WEEKLY_PROGRESS);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/weeklyProgress`)
    )
  );

  unsubs.push(
    onSnapshot(
      subQuery('notifications'),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title || '',
              detail: data.detail || '',
              time: data.time || '',
              read: Boolean(data.read),
              targetPage: data.targetPage || undefined,
              targetId: data.targetId || undefined,
              _createdMs: toTimestampMs(data.createdAt),
            };
          })
          .sort((a, b) => b._createdMs - a._createdMs)
          .map(({ _createdMs: _unused, ...rest }) => rest);
        handlers.onNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`)
    )
  );

  return () => {
    for (const u of unsubs) u();
  };
}

// --- CRUD Helpers ---
export async function syncUserSettingsPatch(
  uid: string,
  patch: Partial<UserSettings>
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  };
  if (patch.onboardingCompleted !== undefined) payload.onboardingCompleted = Boolean(patch.onboardingCompleted);
  if (patch.name !== undefined) payload.name = clampString(patch.name, 120);
  if (patch.avatarUrl !== undefined) payload.avatarUrl = clampString(patch.avatarUrl, 200000);
  if (patch.university !== undefined) payload.university = clampString(patch.university, 160);
  if (patch.semester !== undefined) payload.semester = clampString(patch.semester, 80);
  if (patch.dailyGoalHours !== undefined) {
    payload.dailyGoalHours = Math.min(16, Math.max(0.5, Number(patch.dailyGoalHours) || 2));
  }
  if (patch.pomodoroMinutes !== undefined) {
    payload.pomodoroMinutes = Math.min(180, Math.max(5, Math.round(Number(patch.pomodoroMinutes) || 45)));
  }
  if (patch.breakMinutes !== undefined) {
    payload.breakMinutes = Math.min(60, Math.max(1, Math.round(Number(patch.breakMinutes) || 10)));
  }
  if (patch.themeMode !== undefined) payload.themeMode = patch.themeMode;
  if (patch.accentColor !== undefined) payload.accentColor = patch.accentColor;
  if (patch.studyStreakDays !== undefined) {
    payload.studyStreakDays = Math.max(0, Math.round(Number(patch.studyStreakDays) || 0));
  }
  if (patch.targetExamDate !== undefined) payload.targetExamDate = clampString(patch.targetExamDate, 20);
  if (patch.targetExamLabel !== undefined) payload.targetExamLabel = clampString(patch.targetExamLabel, 120);
  if (patch.homeCoverUrl !== undefined) payload.homeCoverUrl = clampString(patch.homeCoverUrl, 400000);
  if (patch.homeCoverPosition !== undefined) payload.homeCoverPosition = patch.homeCoverPosition;
  if (patch.homeTagline !== undefined) payload.homeTagline = clampString(patch.homeTagline, 160);

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function syncUserStats(
  uid: string,
  stats: UserWorkspaceStats,
  storageUsedBytes: number
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      stats,
      storageUsedBytes: Math.max(0, Math.round(storageUsedBytes)),
      updatedAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking stat sync
  }
}

export async function createOrUpdateSubject(uid: string, s: Subject, isUpdate = false) {
  const path = `users/${uid}/subjects/${s.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'subjects', s.id), toSubjectDoc(uid, s, isUpdate), {
      merge: isUpdate,
    });
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function createOrUpdateExam(uid: string, ex: Exam, isUpdate = false) {
  const path = `users/${uid}/exams/${ex.id}`;
  try {
    if (isUpdate) {
      const { id: _id, ownerId: _owner, ...rest } = toExamDoc(uid, ex, true);
      await updateDoc(doc(db, 'users', uid, 'exams', ex.id), rest);
    } else {
      await setDoc(doc(db, 'users', uid, 'exams', ex.id), toExamDoc(uid, ex, false));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeExamDoc(uid: string, examId: string) {
  const path = `users/${uid}/exams/${examId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'exams', examId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createOrUpdateTask(uid: string, t: TaskItem, isUpdate = false) {
  const path = `users/${uid}/tasks/${t.id}`;
  try {
    if (isUpdate) {
      const { id: _id, ownerId: _owner, ...rest } = toTaskDoc(uid, t, true);
      await updateDoc(doc(db, 'users', uid, 'tasks', t.id), rest);
    } else {
      await setDoc(doc(db, 'users', uid, 'tasks', t.id), toTaskDoc(uid, t, false));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeTaskDoc(uid: string, taskId: string) {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createOrUpdateBook(uid: string, b: StudyBook, isUpdate = false) {
  const path = `users/${uid}/books/${b.id}`;
  try {
    if (isUpdate) {
      const { id: _id, ownerId: _owner, ...rest } = toBookDoc(uid, b, true);
      await updateDoc(doc(db, 'users', uid, 'books', b.id), rest);
    } else {
      await setDoc(doc(db, 'users', uid, 'books', b.id), toBookDoc(uid, b, false));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeBookDoc(uid: string, bookId: string) {
  const path = `users/${uid}/books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'books', bookId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createOrUpdateDocument(uid: string, d: StudyDocument, isUpdate = false) {
  const path = `users/${uid}/documents/${d.id}`;
  try {
    if (isUpdate) {
      const { id: _id, ownerId: _owner, ...rest } = toDocumentDoc(uid, d, true);
      await updateDoc(doc(db, 'users', uid, 'documents', d.id), rest);
    } else {
      await setDoc(doc(db, 'users', uid, 'documents', d.id), toDocumentDoc(uid, d, false));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeDocumentDoc(uid: string, docId: string) {
  const path = `users/${uid}/documents/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'documents', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createOrUpdateDeck(uid: string, deck: FlashcardDeck, isUpdate = false) {
  const path = `users/${uid}/flashcards/${deck.id}`;
  try {
    if (isUpdate) {
      const { id: _id, ownerId: _owner, ...rest } = toDeckDoc(uid, deck, true);
      await updateDoc(doc(db, 'users', uid, 'flashcards', deck.id), rest);
    } else {
      await setDoc(doc(db, 'users', uid, 'flashcards', deck.id), toDeckDoc(uid, deck, false));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function createOrUpdateTile(uid: string, tile: WorkspaceTile, isUpdate = false) {
  const path = `users/${uid}/workspaceTiles/${tile.id}`;
  try {
    if (isUpdate) {
      const { id: _id, ownerId: _owner, ...rest } = toTileDoc(uid, tile, true);
      await updateDoc(doc(db, 'users', uid, 'workspaceTiles', tile.id), rest);
    } else {
      await setDoc(doc(db, 'users', uid, 'workspaceTiles', tile.id), toTileDoc(uid, tile, false));
    }
  } catch (err) {
    handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeTileDoc(uid: string, tileId: string) {
  const path = `users/${uid}/workspaceTiles/${tileId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workspaceTiles', tileId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertWeeklyPoint(uid: string, point: DailyStudyPoint) {
  const dateId = sanitizeFirestoreId(point.date, 'day');
  const path = `users/${uid}/weeklyProgress/${dateId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'weeklyProgress', dateId), {
      day: clampString(point.day, 16),
      date: dateId,
      ownerId: uid,
      hours: Math.min(24, Math.max(0, Number(point.hours) || 0)),
      sessions: Math.max(0, Math.round(Number(point.sessions) || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createNotificationDoc(uid: string, n: NotificationItem) {
  const id = sanitizeFirestoreId(n.id, 'notif');
  const path = `users/${uid}/notifications/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notifications', id), {
      id,
      ownerId: uid,
      title: clampString(n.title, 160),
      detail: clampString(n.detail, 400),
      time: clampString(n.time, 60),
      read: Boolean(n.read),
      ...(n.targetPage ? { targetPage: clampString(n.targetPage, 40) } : {}),
      ...(n.targetId ? { targetId: clampString(n.targetId, 128) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function markNotificationReadDoc(uid: string, notifId: string) {
  const path = `users/${uid}/notifications/${notifId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', notifId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function clearAllUserWorkspaceData(
  uid: string,
  ids: {
    subjects: string[];
    exams: string[];
    tasks: string[];
    books: string[];
    documents: string[];
    decks: string[];
    tiles: string[];
    notifications: string[];
  }
) {
  const batch = writeBatch(db);
  for (const id of ids.subjects) batch.delete(doc(db, 'users', uid, 'subjects', id));
  for (const id of ids.exams) batch.delete(doc(db, 'users', uid, 'exams', id));
  for (const id of ids.tasks) batch.delete(doc(db, 'users', uid, 'tasks', id));
  for (const id of ids.books) batch.delete(doc(db, 'users', uid, 'books', id));
  for (const id of ids.documents) batch.delete(doc(db, 'users', uid, 'documents', id));
  for (const id of ids.decks) batch.delete(doc(db, 'users', uid, 'flashcards', id));
  for (const id of ids.tiles) batch.delete(doc(db, 'users', uid, 'workspaceTiles', id));
  for (const id of ids.notifications) batch.delete(doc(db, 'users', uid, 'notifications', id));

  for (const wp of INITIAL_WEEKLY_PROGRESS) {
    batch.set(doc(db, 'users', uid, 'weeklyProgress', wp.date), {
      day: wp.day,
      date: wp.date,
      ownerId: uid,
      hours: 0,
      sessions: 0,
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(doc(db, 'users', uid), {
    onboardingCompleted: false,
    studyStreakDays: 0,
    targetExamDate: '',
    targetExamLabel: '',
    homeCoverUrl: '',
    homeTagline: '',
    storageUsedBytes: 0,
    stats: {
      subjects: 0,
      exams: 0,
      tasks: 0,
      books: 0,
      documents: 0,
      flashcards: 0,
      tiles: 0,
    },
    updatedAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

// --- Administrator Dashboard Queries & Management ---
export function subscribeAllUsersForAdmin(
  onUsers: (users: AdminUserRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const records: AdminUserRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            email: data.email || '',
            name: data.name || 'Unnamed Student',
            university: data.university || '',
            semester: data.semester || '',
            role: (data.role as UserRole) || 'student',
            accountStatus: (data.accountStatus as AccountStatus) || 'active',
            storageUsedBytes: Number(data.storageUsedBytes) || 0,
            stats: {
              subjects: Number(data.stats?.subjects) || 0,
              exams: Number(data.stats?.exams) || 0,
              tasks: Number(data.stats?.tasks) || 0,
              books: Number(data.stats?.books) || 0,
              documents: Number(data.stats?.documents) || 0,
              flashcards: Number(data.stats?.flashcards) || 0,
              tiles: Number(data.stats?.tiles) || 0,
            },
            studyStreakDays: Number(data.studyStreakDays) || 0,
            createdAtMs: toTimestampMs(data.createdAt),
            lastActiveAtMs: toTimestampMs(data.lastActiveAt),
          };
        })
        .sort((a, b) => b.lastActiveAtMs - a.lastActiveAtMs);
      onUsers(records);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'users');
    }
  );
}

export async function adminSetUserStatus(
  targetUid: string,
  accountStatus: AccountStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      accountStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminSetUserRole(
  adminUid: string,
  targetUser: AdminUserRecord,
  role: UserRole
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUser.uid), {
    role,
    updatedAt: serverTimestamp(),
  });
  if (role === 'admin') {
    batch.set(doc(db, 'admins', targetUser.uid), {
      uid: targetUser.uid,
      email: targetUser.email,
      grantedBy: adminUid,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(doc(db, 'admins', targetUser.uid));
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${targetUser.uid}`);
  }
}
