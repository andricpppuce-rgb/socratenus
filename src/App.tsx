import React, { useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  CreateDocumentModal,
  CreateExamModal,
  CreateTaskModal,
} from './components/Modals';
import { OnboardingScreen } from './components/OnboardingScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StudyProvider, useStudy } from './context/StudyContext';
import { AdminDashboardView } from './views/AdminDashboardView';
import { BookModal, BooksView } from './views/BooksView';
import { CalendarView } from './views/CalendarView';
import { DocumentsView } from './views/DocumentsView';
import { ExamWorkspaceView } from './views/ExamWorkspaceView';
import { ExamsView } from './views/ExamsView';
import { FlashcardsView } from './views/FlashcardsView';
import { HomeView } from './views/HomeView';
import { RevisionPlannerView } from './views/RevisionPlannerView';
import { SettingsView } from './views/SettingsView';
import { StatisticsView } from './views/StatisticsView';
import { SubjectsView } from './views/SubjectsView';
import { WorkspaceView } from './views/WorkspaceView';

function StudyShell() {
  const { user, authLoading, isAdmin } = useAuth();
  const { activePage, settings, workspaceLoading, accountStatus } = useStudy();
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskDefaultDate, setTaskDefaultDate] = useState<string | undefined>(undefined);
  const [taskDefaultExamId, setTaskDefaultExamId] = useState<string | undefined>(undefined);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docModalMode, setDocModalMode] = useState<'note' | 'upload'>('note');
  const [bookModalOpen, setBookModalOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-lavender)] text-white flex items-center justify-center font-display font-bold text-base mx-auto">
            S
          </div>
          <p className="text-[13.5px] text-[var(--ink-muted)]">Checking session...</p>
        </div>
      </div>
    );
  }

  if (!user || !user.emailVerified) {
    return <AuthScreen />;
  }

  if (accountStatus === 'suspended') {
    return <AuthScreen suspended />;
  }

  if (workspaceLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-lavender)] text-white flex items-center justify-center font-display font-bold text-base mx-auto">
            S
          </div>
          <p className="text-[13.5px] text-[var(--ink-muted)]">Loading your private STUDYSPACE...</p>
        </div>
      </div>
    );
  }

  if (!settings.onboardingCompleted) {
    return <OnboardingScreen />;
  }

  const openTaskModal = (opts?: { date?: string; examId?: string }) => {
    setTaskDefaultDate(opts?.date);
    setTaskDefaultExamId(opts?.examId);
    setTaskModalOpen(true);
  };

  const openDocModal = (mode: 'note' | 'upload' = 'note') => {
    setDocModalMode(mode);
    setDocModalOpen(true);
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          onOpenCreateExam={() => setExamModalOpen(true)}
          onOpenCreateTask={() => openTaskModal()}
          onOpenCreateDocument={openDocModal}
          onOpenCreateBook={() => setBookModalOpen(true)}
        />

        <main className="flex-1 overflow-y-auto pb-10">
          {activePage === 'home' && (
            <HomeView
              onOpenCreateExam={() => setExamModalOpen(true)}
              onOpenCreateTask={() => openTaskModal()}
              onOpenCreateDocument={openDocModal}
            />
          )}
          {activePage === 'workspace' && <WorkspaceView />}
          {activePage === 'exams' && (
            <ExamsView onOpenCreateExam={() => setExamModalOpen(true)} />
          )}
          {activePage === 'exam-workspace' && (
            <ExamWorkspaceView
              onOpenCreateTaskForExam={(examId) => openTaskModal({ examId })}
            />
          )}
          {activePage === 'revision-planner' && <RevisionPlannerView />}
          {activePage === 'calendar' && (
            <CalendarView
              onOpenCreateTaskForDate={(date) => openTaskModal({ date })}
            />
          )}
          {activePage === 'subjects' && <SubjectsView />}
          {activePage === 'books' && (
            <BooksView onOpenCreateBook={() => setBookModalOpen(true)} />
          )}
          {activePage === 'documents' && (
            <DocumentsView onOpenCreateDocument={openDocModal} />
          )}
          {activePage === 'flashcards' && <FlashcardsView />}
          {activePage === 'statistics' && <StatisticsView />}
          {activePage === 'settings' && <SettingsView />}
          {activePage === 'admin' && isAdmin && <AdminDashboardView />}
        </main>
      </div>

      {examModalOpen && (
        <CreateExamModal
          open={examModalOpen}
          onClose={() => setExamModalOpen(false)}
        />
      )}
      {taskModalOpen && (
        <CreateTaskModal
          open={taskModalOpen}
          onClose={() => setTaskModalOpen(false)}
          defaultDate={taskDefaultDate}
          defaultExamId={taskDefaultExamId}
        />
      )}
      {docModalOpen && (
        <CreateDocumentModal
          open={docModalOpen}
          mode={docModalMode}
          onClose={() => setDocModalOpen(false)}
        />
      )}
      {bookModalOpen && (
        <BookModal
          open={bookModalOpen}
          onClose={() => setBookModalOpen(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StudyProvider>
          <StudyShell />
        </StudyProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

