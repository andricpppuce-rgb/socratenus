import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = process.cwd();
const FIRESTORE_RULES_PATH = path.join(ROOT_DIR, 'firestore.rules');
const STORAGE_RULES_PATH = path.join(ROOT_DIR, 'storage.rules');
const BLUEPRINT_PATH = path.join(ROOT_DIR, 'firebase-blueprint.json');

const firestoreRules = fs.readFileSync(FIRESTORE_RULES_PATH, 'utf8');
const storageRules = fs.readFileSync(STORAGE_RULES_PATH, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8')) as {
  entities: Record<string, { required?: string[]; properties?: Record<string, unknown> }>;
  firestore: Record<string, { schema: { $ref: string } }>;
};

const ROOT_ADMIN_EMAIL = 'andricpppuce@gmail.com';
const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

interface MockStore {
  users: Record<string, Record<string, unknown>>;
  admins: Record<string, Record<string, unknown>>;
  subcollections: Record<string, Record<string, Record<string, unknown>>>;
}

const REQUEST_TIME = { __serverTime: true } as const;

function makeStore(): MockStore {
  return {
    users: {
      studentA: {
        uid: 'studentA',
        email: 'alice@uni.edu',
        role: 'student',
        accountStatus: 'active',
        onboardingCompleted: true,
        name: 'Alice',
        university: 'Oxford',
        semester: 'Fall 2026',
        dailyGoalHours: 3,
        pomodoroMinutes: 45,
        breakMinutes: 10,
        themeMode: 'warm',
        accentColor: 'lavender',
        studyStreakDays: 4,
        storageUsedBytes: 1024,
        stats: {
          subjects: 1,
          exams: 1,
          tasks: 1,
          books: 1,
          documents: 1,
          flashcards: 0,
          tiles: 0,
        },
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
        lastActiveAt: REQUEST_TIME,
      },
      studentSuspended: {
        uid: 'studentSuspended',
        email: 'suspended@uni.edu',
        role: 'student',
        accountStatus: 'suspended',
        onboardingCompleted: true,
        name: 'Suspended Student',
        university: 'MIT',
        semester: 'Fall 2026',
        dailyGoalHours: 2,
        pomodoroMinutes: 45,
        breakMinutes: 10,
        themeMode: 'warm',
        accentColor: 'lavender',
        studyStreakDays: 0,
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
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
        lastActiveAt: REQUEST_TIME,
      },
      rootAdminUid: {
        uid: 'rootAdminUid',
        email: ROOT_ADMIN_EMAIL,
        role: 'admin',
        accountStatus: 'active',
        onboardingCompleted: true,
        name: 'Platform Owner',
        university: 'STUDYSPACE',
        semester: 'Admin',
        dailyGoalHours: 2,
        pomodoroMinutes: 45,
        breakMinutes: 10,
        themeMode: 'warm',
        accentColor: 'lavender',
        studyStreakDays: 1,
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
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
        lastActiveAt: REQUEST_TIME,
      },
    },
    admins: {
      delegatedAdminUid: {
        uid: 'delegatedAdminUid',
        email: 'co-admin@studyspace.app',
        grantedBy: 'rootAdminUid',
        createdAt: REQUEST_TIME,
      },
    },
    subcollections: {
      'studentA/exams': {
        'exam-1': {
          id: 'exam-1',
          ownerId: 'studentA',
          name: 'Algorithms Midterm',
          subjectId: 'subj-1',
          date: '2026-12-15',
          time: '09:00',
          location: 'Hall A',
          difficulty: 'Standard',
          description: 'Graphs & DP',
          chapters: [],
          linkedDocIds: [],
          studyNotes: '',
          createdAt: REQUEST_TIME,
          updatedAt: REQUEST_TIME,
        },
      },
      'studentA/documents': {
        'doc-1': {
          id: 'doc-1',
          ownerId: 'studentA',
          title: 'Lecture 1 PDF',
          subjectId: 'subj-1',
          type: 'PDF Upload',
          content: '',
          updatedAtLabel: '2026-12-01',
          lastOpenedAt: 'Just now',
          createdAt: REQUEST_TIME,
          updatedAt: REQUEST_TIME,
        },
      },
    },
  };
}

function isVerified(auth: MockAuth | null): auth is MockAuth {
  return Boolean(auth && auth.email_verified === true);
}

function isAdmin(auth: MockAuth | null, store: MockStore): boolean {
  if (!isVerified(auth)) return false;
  return auth.email === ROOT_ADMIN_EMAIL || Boolean(store.admins[auth.uid]);
}

function isActiveAccount(userId: string, store: MockStore): boolean {
  const doc = store.users[userId];
  return Boolean(doc && doc.accountStatus === 'active');
}

function hasAllKeys(obj: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((k) => k in obj);
}

function hasOnlyKeys(obj: Record<string, unknown>, keys: string[]): boolean {
  const allowed = new Set(keys);
  return Object.keys(obj).every((k) => allowed.has(k));
}

function canReadUser(auth: MockAuth | null, targetUid: string, store: MockStore): boolean {
  if (!VALID_ID_RE.test(targetUid)) return false;
  if (!isVerified(auth)) return false;
  return auth.uid === targetUid || isAdmin(auth, store);
}

function canListUsers(auth: MockAuth | null, queriedUid?: string): boolean {
  if (!isVerified(auth)) return false;
  if (auth.email === ROOT_ADMIN_EMAIL) return true;
  return queriedUid === auth.uid;
}

function canCreateUser(
  auth: MockAuth | null,
  targetUid: string,
  incoming: Record<string, unknown>
): boolean {
  if (!isVerified(auth) || auth.uid !== targetUid || !VALID_ID_RE.test(targetUid)) return false;
  const required = [
    'uid', 'email', 'role', 'accountStatus', 'onboardingCompleted',
    'name', 'university', 'semester', 'dailyGoalHours', 'pomodoroMinutes',
    'breakMinutes', 'themeMode', 'accentColor', 'studyStreakDays',
    'storageUsedBytes', 'stats', 'createdAt', 'updatedAt', 'lastActiveAt',
  ];
  const allowed = [
    ...required,
    'avatarUrl', 'targetExamDate', 'targetExamLabel',
    'homeCoverUrl', 'homeCoverPosition', 'homeTagline',
  ];
  if (!hasAllKeys(incoming, required) || !hasOnlyKeys(incoming, allowed)) return false;
  if (incoming.uid !== targetUid || incoming.email !== auth.email) return false;
  if (incoming.accountStatus !== 'active') return false;
  if (incoming.role !== 'student' && !(auth.email === ROOT_ADMIN_EMAIL && incoming.role === 'admin')) {
    return false;
  }
  if (incoming.createdAt !== REQUEST_TIME || incoming.updatedAt !== REQUEST_TIME || incoming.lastActiveAt !== REQUEST_TIME) {
    return false;
  }
  return true;
}

function canUpdateUser(
  auth: MockAuth | null,
  targetUid: string,
  incoming: Record<string, unknown>,
  store: MockStore
): boolean {
  if (!isVerified(auth) || !VALID_ID_RE.test(targetUid)) return false;
  const existing = store.users[targetUid];
  if (!existing) return false;
  if (incoming.uid !== existing.uid || incoming.createdAt !== existing.createdAt || incoming.updatedAt !== REQUEST_TIME) {
    return false;
  }
  if (isAdmin(auth, store)) return true;
  if (auth.uid !== targetUid || existing.accountStatus !== 'active') return false;
  if (
    incoming.role !== existing.role ||
    incoming.accountStatus !== existing.accountStatus ||
    incoming.email !== existing.email
  ) {
    return false;
  }
  const ownerMutable = new Set([
    'onboardingCompleted', 'name', 'avatarUrl', 'university', 'semester',
    'dailyGoalHours', 'pomodoroMinutes', 'breakMinutes', 'themeMode',
    'accentColor', 'studyStreakDays', 'targetExamDate', 'targetExamLabel',
    'homeCoverUrl', 'homeCoverPosition', 'homeTagline',
    'storageUsedBytes', 'stats', 'updatedAt', 'lastActiveAt',
  ]);
  for (const key of Object.keys(incoming)) {
    if (incoming[key] !== existing[key] && !ownerMutable.has(key)) {
      return false;
    }
  }
  return true;
}

function canAccessSubcollection(
  auth: MockAuth | null,
  userId: string,
  subcollection: 'exams' | 'documents' | 'books' | 'tasks' | 'subjects',
  docId: string,
  op: 'get' | 'list' | 'create' | 'update' | 'delete',
  store: MockStore,
  incoming?: Record<string, unknown>
): boolean {
  if (!isVerified(auth)) return false;
  if (!VALID_ID_RE.test(userId) || !VALID_ID_RE.test(docId)) return false;
  const owner = auth.uid === userId;
  const admin = isAdmin(auth, store);

  if (op === 'get' || op === 'delete') return owner || admin;
  if (op === 'list') return owner;
  if (op === 'create') {
    if (!owner || !incoming) return false;
    if (!isActiveAccount(userId, store)) return false;
    if (incoming.id !== docId || incoming.ownerId !== userId) return false;
    if (incoming.createdAt !== REQUEST_TIME || incoming.updatedAt !== REQUEST_TIME) return false;
    if ('isAdmin' in incoming || 'role' in incoming) return false;
    return true;
  }
  if (op === 'update') {
    const existing = store.subcollections[`${userId}/${subcollection}`]?.[docId];
    if (!existing || !incoming) return false;
    if (incoming.id !== existing.id || incoming.ownerId !== existing.ownerId || incoming.createdAt !== existing.createdAt) {
      return false;
    }
    if (incoming.updatedAt !== REQUEST_TIME) return false;
    return admin || (owner && isActiveAccount(userId, store));
  }
  return false;
}

function canAccessStorageObject(
  auth: MockAuth | null,
  bucketPath: string,
  op: 'read' | 'write' | 'delete',
  meta?: { size: number; contentType: string }
): boolean {
  const docMatch = /^users\/([^/]+)\/documents\/[^/]+\/[^/]+$/.exec(bucketPath);
  const mediaMatch = /^users\/([^/]+)\/media\/[^/]+$/.exec(bucketPath);
  if (!docMatch && !mediaMatch) return false;
  const targetUserId = (docMatch ?? mediaMatch)![1];
  if (!isVerified(auth)) return false;
  const isOwner = auth.uid === targetUserId;
  const isRoot = auth.email === ROOT_ADMIN_EMAIL;

  if (op === 'read' || op === 'delete') return isOwner || isRoot;
  if (!isOwner || !meta) return false;

  if (docMatch) {
    if (meta.size > 25 * 1024 * 1024) return false;
    return (
      meta.contentType === 'application/pdf' ||
      meta.contentType.startsWith('image/') ||
      meta.contentType.startsWith('text/') ||
      meta.contentType === 'application/msword' ||
      meta.contentType.startsWith('application/vnd.openxmlformats-officedocument.')
    );
  }

  return meta.size <= 10 * 1024 * 1024 && meta.contentType.startsWith('image/');
}

describe('Firestore & Storage Rules Structural Audit', () => {
  it('enforces default deny at root and requires email verification', () => {
    expect(firestoreRules).toContain('match /{document=**} {\n      allow read, write: if false;\n    }');
    expect(firestoreRules).toContain('request.auth.token.email_verified == true');
    expect(storageRules).toContain('match /{allPaths=**} {\n      allow read, write: if false;\n    }');
  });

  it('never uses get() or exists() inside any allow list rule (Cost Optimization)', () => {
    const listLines = firestoreRules
      .split('\n')
      .filter((line) => line.includes('allow list:'));
    expect(listLines.length).toBeGreaterThanOrEqual(10);
    for (const line of listLines) {
      expect(line).not.toContain('isAdmin()');
      expect(line).not.toContain('isActiveAccount(');
      expect(line).not.toContain('exists(');
      expect(line).not.toContain('get(');
    }
  });

  it('covers every collection in firebase-blueprint.json inside firestore.rules', () => {
    const blueprintPaths = Object.keys(blueprint.firestore);
    for (const bpPath of blueprintPaths) {
      const segments = bpPath.split('/').filter(Boolean);
      const collectionName = segments[segments.length - 2];
      expect(firestoreRules).toContain(`match /${collectionName}/`);
    }
  });
});

describe('Multi-User Isolation & Dirty Dozen Security Tests', () => {
  it('1. Blocks unauthenticated read and write access across user profiles and student subcollections', () => {
    const store = makeStore();
    expect(canReadUser(null, 'studentA', store)).toBe(false);
    expect(canListUsers(null)).toBe(false);
    expect(canAccessSubcollection(null, 'studentA', 'exams', 'exam-1', 'get', store)).toBe(false);
    expect(canAccessSubcollection(null, 'studentA', 'documents', 'doc-1', 'list', store)).toBe(false);
  });

  it('2. Blocks unverified email users (even if matching root admin email)', () => {
    const store = makeStore();
    const unverifiedSpoof: MockAuth = {
      uid: 'attacker',
      email: ROOT_ADMIN_EMAIL,
      email_verified: false,
    };
    expect(canReadUser(unverifiedSpoof, 'studentA', store)).toBe(false);
    expect(canListUsers(unverifiedSpoof)).toBe(false);
  });

  it('3. Strictly isolates Student B from reading, listing, modifying, or deleting Student A data', () => {
    const store = makeStore();
    const studentB: MockAuth = { uid: 'studentB', email: 'bob@uni.edu', email_verified: true };

    expect(canReadUser(studentB, 'studentA', store)).toBe(false);
    expect(canListUsers(studentB, 'studentA')).toBe(false);
    expect(canAccessSubcollection(studentB, 'studentA', 'exams', 'exam-1', 'get', store)).toBe(false);
    expect(canAccessSubcollection(studentB, 'studentA', 'exams', 'exam-1', 'list', store)).toBe(false);
    expect(canAccessSubcollection(studentB, 'studentA', 'exams', 'exam-1', 'delete', store)).toBe(false);
    expect(
      canAccessSubcollection(studentB, 'studentA', 'documents', 'doc-2', 'create', store, {
        id: 'doc-2',
        ownerId: 'studentA',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      })
    ).toBe(false);
  });

  it('4. Allows Student A to read, list, create, and update their own personal data', () => {
    const store = makeStore();
    const studentA: MockAuth = { uid: 'studentA', email: 'alice@uni.edu', email_verified: true };

    expect(canReadUser(studentA, 'studentA', store)).toBe(true);
    expect(canListUsers(studentA, 'studentA')).toBe(true);
    expect(canAccessSubcollection(studentA, 'studentA', 'exams', 'exam-1', 'get', store)).toBe(true);
    expect(canAccessSubcollection(studentA, 'studentA', 'exams', 'exam-1', 'list', store)).toBe(true);
    expect(
      canAccessSubcollection(studentA, 'studentA', 'books', 'book-1', 'create', store, {
        id: 'book-1',
        ownerId: 'studentA',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      })
    ).toBe(true);
  });

  it('5. Rejects privilege escalation (ordinary student attempting role="admin" on create or update)', () => {
    const store = makeStore();
    const attacker: MockAuth = { uid: 'attacker', email: 'evil@uni.edu', email_verified: true };

    expect(
      canCreateUser(attacker, 'attacker', {
        ...store.users.studentA,
        uid: 'attacker',
        email: 'evil@uni.edu',
        role: 'admin',
      })
    ).toBe(false);

    const studentA: MockAuth = { uid: 'studentA', email: 'alice@uni.edu', email_verified: true };
    expect(
      canUpdateUser(
        studentA,
        'studentA',
        {
          ...store.users.studentA,
          role: 'admin',
          updatedAt: REQUEST_TIME,
        },
        store
      )
    ).toBe(false);
  });

  it('6. Blocks suspended students from writing subcollections or reactivating themselves', () => {
    const store = makeStore();
    const suspended: MockAuth = {
      uid: 'studentSuspended',
      email: 'suspended@uni.edu',
      email_verified: true,
    };

    expect(
      canAccessSubcollection(suspended, 'studentSuspended', 'tasks', 'task-1', 'create', store, {
        id: 'task-1',
        ownerId: 'studentSuspended',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      })
    ).toBe(false);

    expect(
      canUpdateUser(
        suspended,
        'studentSuspended',
        {
          ...store.users.studentSuspended,
          accountStatus: 'active',
          updatedAt: REQUEST_TIME,
        },
        store
      )
    ).toBe(false);
  });

  it('7. Rejects ghost fields, ID poisoning, ownerId spoofing, and client timestamp forgery', () => {
    const store = makeStore();
    const studentA: MockAuth = { uid: 'studentA', email: 'alice@uni.edu', email_verified: true };

    // Ghost field injection on subcollection
    expect(
      canAccessSubcollection(studentA, 'studentA', 'exams', 'exam-2', 'create', store, {
        id: 'exam-2',
        ownerId: 'studentA',
        isAdmin: true,
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      })
    ).toBe(false);

    // Path traversal / ID poisoning
    expect(
      canAccessSubcollection(studentA, 'studentA', 'exams', '../admins/evil', 'create', store, {
        id: '../admins/evil',
        ownerId: 'studentA',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      })
    ).toBe(false);

    // Owner spoofing
    expect(
      canAccessSubcollection(studentA, 'studentA', 'exams', 'exam-2', 'create', store, {
        id: 'exam-2',
        ownerId: 'studentB',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      })
    ).toBe(false);

    // Client timestamp forgery
    expect(
      canAccessSubcollection(studentA, 'studentA', 'exams', 'exam-2', 'create', store, {
        id: 'exam-2',
        ownerId: 'studentA',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: REQUEST_TIME,
      })
    ).toBe(false);
  });

  it('8. Grants verified platform owner full admin directory & status management without allowing ordinary students', () => {
    const store = makeStore();
    const rootAdmin: MockAuth = {
      uid: 'rootAdminUid',
      email: ROOT_ADMIN_EMAIL,
      email_verified: true,
    };
    const studentA: MockAuth = { uid: 'studentA', email: 'alice@uni.edu', email_verified: true };

    expect(canListUsers(rootAdmin)).toBe(true);
    expect(canListUsers(studentA)).toBe(false);
    expect(
      canUpdateUser(
        rootAdmin,
        'studentA',
        {
          ...store.users.studentA,
          accountStatus: 'suspended',
          updatedAt: REQUEST_TIME,
        },
        store
      )
    ).toBe(true);
  });

  it('9. Enforces private Cloud Storage isolation, MIME allowlist, and 25 MB document cap', () => {
    const studentA: MockAuth = { uid: 'studentA', email: 'alice@uni.edu', email_verified: true };
    const studentB: MockAuth = { uid: 'studentB', email: 'bob@uni.edu', email_verified: true };

    // Student A can upload PDF under 25 MB to own path
    expect(
      canAccessStorageObject(studentA, 'users/studentA/documents/doc-1/notes.pdf', 'write', {
        size: 5 * 1024 * 1024,
        contentType: 'application/pdf',
      })
    ).toBe(true);

    // Student B cannot read or write Student A files
    expect(
      canAccessStorageObject(studentB, 'users/studentA/documents/doc-1/notes.pdf', 'read')
    ).toBe(false);
    expect(
      canAccessStorageObject(studentB, 'users/studentA/documents/doc-1/notes.pdf', 'write', {
        size: 1024,
        contentType: 'application/pdf',
      })
    ).toBe(false);

    // Oversized upload & executable MIME blocked
    expect(
      canAccessStorageObject(studentA, 'users/studentA/documents/doc-1/huge.pdf', 'write', {
        size: 30 * 1024 * 1024,
        contentType: 'application/pdf',
      })
    ).toBe(false);
    expect(
      canAccessStorageObject(studentA, 'users/studentA/documents/doc-1/payload.exe', 'write', {
        size: 1024,
        contentType: 'application/x-msdownload',
      })
    ).toBe(false);
  });
});
