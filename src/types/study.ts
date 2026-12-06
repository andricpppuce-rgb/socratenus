export type NavPage =
  | 'home'
  | 'workspace'
  | 'exams'
  | 'exam-workspace'
  | 'revision-planner'
  | 'calendar'
  | 'subjects'
  | 'books'
  | 'documents'
  | 'flashcards'
  | 'statistics'
  | 'settings'
  | 'admin';

export type SubjectAccent = 'lavender' | 'blue' | 'sage' | 'amber' | 'slate';

export interface Subject {
  id: string;
  code: string;
  name: string;
  instructor: string;
  room: string;
  credits: number;
  targetGrade: string;
  accent: SubjectAccent;
  syllabusProgress: number;
}

export type ChapterConfidence = 'Low' | 'Medium' | 'High';

export interface ExamChapter {
  id: string;
  title: string;
  estimatedHours: number;
  completed: boolean;
  confidence: ChapterConfidence;
  notes?: string;
}

export type ExamDifficulty = 'Foundation' | 'Standard' | 'Challenging' | 'Intensive';

export interface Exam {
  id: string;
  name: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  time: string;
  location: string;
  difficulty: ExamDifficulty;
  description: string;
  chapters: ExamChapter[];
  linkedDocIds: string[];
  studyNotes: string;
}

export type TaskType = 'Revision' | 'Assignment' | 'Lecture' | 'Practice';

export interface TaskItem {
  id: string;
  title: string;
  subjectId: string;
  examId?: string;
  date: string; // YYYY-MM-DD
  timeBlock: string; // e.g., "09:00 - 10:30"
  durationMin: number;
  type: TaskType;
  completed: boolean;
}

export type DocumentType = 'Note' | 'Summary' | 'Formula Sheet' | 'PDF Upload';

export interface StudyDocument {
  id: string;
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
  updatedAt: string;
  lastOpenedAt: string;
  starred?: boolean;
}

export type BookSource = 'Library' | 'Personal' | 'Digital';
export type BookStatus = 'To Read' | 'Reading' | 'Completed';

export interface StudyBook {
  id: string;
  title: string;
  author: string;
  subjectId: string;
  subjectName?: string;
  source: BookSource;
  libraryCallNumber?: string;
  readUntilDate: string; // YYYY-MM-DD
  libraryReturnDate?: string; // YYYY-MM-DD
  totalPages: number;
  currentPage: number;
  status: BookStatus;
  notes: string;
}

export type CardMastery = 'New' | 'Learning' | 'Mastered';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  mastery: CardMastery;
  reviews: number;
}

export interface FlashcardDeck {
  id: string;
  title: string;
  subjectId: string;
  examId?: string;
  description: string;
  cards: Flashcard[];
}

export type TileType = 'checklist' | 'note' | 'countdown' | 'links';
export type TileTint = 'white' | 'lavender' | 'blue' | 'warm';

export interface TileChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface WorkspaceTile {
  id: string;
  column: 0 | 1 | 2;
  order: number;
  title: string;
  type: TileType;
  tint: TileTint;
  subjectId?: string;
  examId?: string;
  content: string;
  items?: TileChecklistItem[];
}

export interface DailyStudyPoint {
  day: string;
  date: string;
  hours: number;
  sessions: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  targetPage?: NavPage;
  targetId?: string;
}

export type ThemeMode = 'warm' | 'crisp' | 'dark';
export type AccentColor = 'lavender' | 'blue' | 'sage' | 'amber' | 'rose' | 'slate';

export interface UserSettings {
  onboardingCompleted: boolean;
  name: string;
  avatarUrl?: string;
  email: string;
  university: string;
  semester: string;
  dailyGoalHours: number;
  pomodoroMinutes: number;
  breakMinutes: number;
  themeMode: ThemeMode;
  accentColor: AccentColor;
  studyStreakDays: number;
  targetExamDate?: string;
  targetExamLabel?: string;
  homeCoverUrl?: string;
  homeCoverPosition?: 'top' | 'center' | 'bottom';
  homeTagline?: string;
}

export type UserRole = 'student' | 'admin';
export type AccountStatus = 'active' | 'suspended';

export interface UserWorkspaceStats {
  subjects: number;
  exams: number;
  tasks: number;
  books: number;
  documents: number;
  flashcards: number;
  tiles: number;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  name: string;
  university: string;
  semester: string;
  role: UserRole;
  accountStatus: AccountStatus;
  storageUsedBytes: number;
  stats: UserWorkspaceStats;
  studyStreakDays: number;
  createdAtMs: number;
  lastActiveAtMs: number;
}
