import {
  DailyStudyPoint,
  Exam,
  FlashcardDeck,
  NotificationItem,
  StudyBook,
  StudyDocument,
  Subject,
  TaskItem,
  UserSettings,
  WorkspaceTile,
} from '../types/study';

export const TODAY_ISO = '2026-12-01';

export const INITIAL_SETTINGS: UserSettings = {
  onboardingCompleted: false,
  name: '',
  avatarUrl: '',
  email: '',
  university: '',
  semester: '',
  dailyGoalHours: 2,
  pomodoroMinutes: 45,
  breakMinutes: 10,
  themeMode: 'warm',
  accentColor: 'lavender',
  studyStreakDays: 0,
  targetExamDate: '',
  targetExamLabel: '',
  homeCoverUrl: '',
  homeCoverPosition: 'center',
  homeTagline: '',
};

export const INITIAL_SUBJECTS: Subject[] = [];

export const INITIAL_EXAMS: Exam[] = [];

export const INITIAL_TASKS: TaskItem[] = [];

export const INITIAL_DOCUMENTS: StudyDocument[] = [];

export const INITIAL_BOOKS: StudyBook[] = [];

export const INITIAL_FLASHCARD_DECKS: FlashcardDeck[] = [];

export const INITIAL_WORKSPACE_TILES: WorkspaceTile[] = [];

export const INITIAL_WEEKLY_PROGRESS: DailyStudyPoint[] = [
  { day: 'Mon', date: '2026-11-25', hours: 0, sessions: 0 },
  { day: 'Tue', date: '2026-11-26', hours: 0, sessions: 0 },
  { day: 'Wed', date: '2026-11-27', hours: 0, sessions: 0 },
  { day: 'Thu', date: '2026-11-28', hours: 0, sessions: 0 },
  { day: 'Fri', date: '2026-11-29', hours: 0, sessions: 0 },
  { day: 'Sat', date: '2026-11-30', hours: 0, sessions: 0 },
  { day: 'Sun', date: '2026-12-01', hours: 0, sessions: 0 },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
