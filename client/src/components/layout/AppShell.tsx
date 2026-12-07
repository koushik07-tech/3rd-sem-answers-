import type { ReactNode } from 'react';
import {
  BookOpen,
  Flame,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  UserCircle2,
  Zap,
} from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useStudyStore } from '../../store/useStudyStore';
import { useUiStore } from '../../store/useUiStore';
import { ToastContainer } from '../common/ToastContainer';
import { AuthModal } from './AuthModal';
import { PomodoroWidget } from './PomodoroWidget';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/library', label: 'Library', icon: BookOpen },
  { to: '/exam', label: 'Exam Mode', icon: GraduationCap },
  { to: '/arcade', label: 'Arcade', icon: Gamepad2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const setAuthModalOpen = useAuthStore((s) => s.setAuthModalOpen);
  const logout = useAuthStore((s) => s.logout);

  const progress = useStudyStore((s) => s.progress);
  const pauseQuestionTimer = useStudyStore((s) => s.pauseQuestionTimer);
  const openBreakArcade = useUiStore((s) => s.openBreakArcade);
  const location = useLocation();

  const marksCovered = progress.completedIds.length * 15;

  function triggerBoredBreak() {
    const match = location.pathname.match(/^\/q\/([^/]+)$/);
    const activeQ = match ? match[1] : null;
    if (activeQ) {
      pauseQuestionTimer(activeQ);
    }
    openBreakArcade({ game: 'hub', returnQuestionId: activeQ, durationMinutes: 5 });
  }

  return (
    <div className="flex min-h-screen flex-col pb-20 lg:pb-0">
      {/* Top header */}
      <header className="sticky top-0 z-40 border-b border-slate-500/15 bg-white/80 backdrop-blur-xl dark:bg-[#0b1020]/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 sq-focus-ring rounded-xl">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight">StudyQuest</span>
              <span className="ml-2 hidden rounded-md bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-500 dark:text-violet-300 sm:inline">
                SEM 3
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `sq-focus-ring flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-violet-600/15 text-violet-600 dark:bg-violet-500/20 dark:text-cyan-300'
                        : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Right status pills */}
          <div className="flex items-center gap-2">
            <div
              className="hidden items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-500 dark:text-amber-300 sm:flex"
              title="Daily study streak"
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{progress.streak}d</span>
            </div>

            <div
              className="hidden items-center gap-1.5 rounded-xl border border-lime-500/30 bg-lime-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-lime-600 dark:text-lime-300 md:flex"
              title={`${marksCovered} / 675 marks covered`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>
                Lv.{progress.level} · {progress.xp} XP
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="sq-focus-ring flex items-center gap-1.5 rounded-xl border border-slate-500/25 bg-slate-200/50 px-3 py-1.5 text-xs font-medium hover:border-violet-400/50 dark:bg-slate-800/70"
            >
              <UserCircle2 className="h-4 w-4 text-cyan-400" />
              <span className="max-w-[100px] truncate">{user?.name ?? 'Guest Scholar'}</span>
            </button>

            {user && !user.isGuest && (
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="sq-focus-ring rounded-xl border border-slate-500/25 p-1.5 text-slate-400 hover:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main layout with persistent focus side widget on desktop */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6">
        <main className="min-w-0 flex-1">{children}</main>

        <aside className="hidden w-64 shrink-0 xl:block">
          <div className="sticky top-24 space-y-4">
            <PomodoroWidget />
            <div className="sq-panel p-4 text-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span>Marks covered</span>
                <span className="font-mono font-bold text-lime-400">{marksCovered} / 675</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 via-cyan-400 to-lime-400 transition-all duration-500"
                  style={{ width: `${Math.min(100, (marksCovered / 675) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                {progress.completedIds.length} of 45 questions completed
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Floating "I'm bored 😵" button */}
      <button
        type="button"
        onClick={triggerBoredBreak}
        className="sq-focus-ring fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-full border border-violet-400/50 bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-xs font-bold text-white shadow-glow transition hover:scale-105 lg:bottom-6 lg:left-6"
        aria-label="Open Break Arcade"
      >
        <span>I&apos;m bored 😵</span>
      </button>

      {/* Mobile bottom nav */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-slate-500/20 bg-white/95 py-1.5 backdrop-blur-lg dark:bg-[#0b1020]/95 lg:hidden"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
                  isActive ? 'text-cyan-400' : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label === 'Exam Mode' ? 'Exam' : item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <AuthModal />
      <ToastContainer />
    </div>
  );
}
