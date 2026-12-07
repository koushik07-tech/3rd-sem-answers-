import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Skeleton } from './components/common/Skeleton';
import { BreakArcadeModal } from './components/games/BreakArcadeModal';
import { AppShell } from './components/layout/AppShell';
import { useAuthStore } from './store/useAuthStore';
import { useStudyStore } from './store/useStudyStore';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const StudyPage = lazy(() => import('./pages/StudyPage'));
const ExamPage = lazy(() => import('./pages/ExamPage'));
const ArcadePage = lazy(() => import('./pages/ArcadePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const hydrateAll = useStudyStore((s) => s.hydrateAll);
  const settings = useStudyStore((s) => s.settings);

  useEffect(() => {
    void (async () => {
      await initAuth();
      await hydrateAll();
    })();
  }, [initAuth, hydrateAll]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.classList.toggle('high-contrast-code', settings.highContrastCode);
  }, [settings.theme, settings.reduceMotion, settings.highContrastCode]);

  return (
    <BrowserRouter>
      <AppShell>
        <Suspense
          fallback={
            <div className="space-y-4">
              <Skeleton className="h-40 w-full" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/q/:id" element={<StudyPage />} />
            <Route path="/exam" element={<ExamPage />} />
            <Route path="/arcade" element={<ArcadePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AppShell>
      <BreakArcadeModal />
    </BrowserRouter>
  );
}

export default App;
