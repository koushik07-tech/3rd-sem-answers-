import { Suspense, lazy, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Skeleton } from './components/common/Skeleton';
import { BreakArcadeModal } from './components/games/BreakArcadeModal';
import { AppShell } from './components/layout/AppShell';
import { useAuthStore } from './store/useAuthStore';
import { useStudyStore } from './store/useStudyStore';
import { useUiStore } from './store/useUiStore';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const StudyPage = lazy(() => import('./pages/StudyPage'));
const ExamPage = lazy(() => import('./pages/ExamPage'));
const ArcadePage = lazy(() => import('./pages/ArcadePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function ProtectedLayout({
  children,
  requireAdmin = false,
}: {
  children: ReactNode;
  requireAdmin?: boolean;
}) {
  return (
    <ProtectedRoute requireAdmin={requireAdmin}>
      <AppShell>{children}</AppShell>
      <BreakArcadeModal />
    </ProtectedRoute>
  );
}

function SessionWatcher() {
  const navigate = useNavigate();
  const clearOnLogout = useStudyStore((s) => s.clearOnLogout);
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => {
    function handleExpired() {
      clearOnLogout();
      pushToast({
        title: 'Session expired',
        description: 'Please sign in again to continue.',
        variant: 'warning',
      });
      navigate('/login', { replace: true });
    }
    window.addEventListener('sq:session-expired', handleExpired);
    return () => window.removeEventListener('sq:session-expired', handleExpired);
  }, [clearOnLogout, navigate, pushToast]);

  return null;
}

export function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const user = useAuthStore((s) => s.user);
  const hydrateAll = useStudyStore((s) => s.hydrateAll);
  const settings = useStudyStore((s) => s.settings);

  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (user) {
      void hydrateAll();
    }
  }, [user, hydrateAll]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.classList.toggle('high-contrast-code', settings.highContrastCode);
  }, [settings.theme, settings.reduceMotion, settings.highContrastCode]);

  return (
    <BrowserRouter>
      <SessionWatcher />
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl space-y-4 p-6">
            <Skeleton className="h-40 w-full" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        }
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/"
            element={
              <ProtectedLayout>
                <DashboardPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/library"
            element={
              <ProtectedLayout>
                <LibraryPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/q/:id"
            element={
              <ProtectedLayout>
                <StudyPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/exam"
            element={
              <ProtectedLayout>
                <ExamPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/arcade"
            element={
              <ProtectedLayout>
                <ArcadePage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedLayout>
                <SettingsPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedLayout requireAdmin>
                <AdminPage />
              </ProtectedLayout>
            }
          />
          <Route
            path="*"
            element={
              <ProtectedLayout>
                <NotFoundPage />
              </ProtectedLayout>
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
