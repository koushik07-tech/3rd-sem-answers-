import { useState, type FormEvent } from 'react';
import { Lock, Mail, Sparkles, User, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useStudyStore } from '../../store/useStudyStore';
import { useUiStore } from '../../store/useUiStore';

export function AuthModal() {
  const open = useAuthStore((s) => s.authModalOpen);
  const setOpen = useAuthStore((s) => s.setAuthModalOpen);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const backendOnline = useAuthStore((s) => s.backendOnline);
  const hydrateAll = useStudyStore((s) => s.hydrateAll);
  const pushToast = useUiStore((s) => s.pushToast);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        pushToast({ title: 'Welcome back!', variant: 'success' });
      } else {
        await register(name, email, password);
        pushToast({ title: 'Account created! Progress synced.', variant: 'success' });
      }
      await hydrateAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuest() {
    setError(null);
    setSubmitting(true);
    try {
      await continueAsGuest();
      await hydrateAll();
      pushToast({ title: 'Studying as Guest Scholar', variant: 'info' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start guest session');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="sq-panel-solid relative w-full max-w-md border border-violet-500/30 p-6 shadow-glow">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800/40 hover:text-white"
          aria-label="Close authentication modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/20 text-violet-400">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 id="auth-modal-title" className="font-display text-lg font-bold">
              {mode === 'login' ? 'Sign in to StudyQuest' : 'Create StudyQuest Account'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sync XP, streaks, bookmarks, and leaderboard scores per user.
            </p>
          </div>
        </div>

        {!backendOnline && (
          <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
            Running in offline/static mode. Progress is saved in your browser; connect the StudyQuest API server for account sync.
          </div>
        )}

        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-200/50 p-1 dark:bg-slate-900/70">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === 'login'
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              mode === 'register'
                ? 'bg-violet-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Koushik"
                  className="w-full rounded-xl border border-slate-300/30 bg-slate-100/80 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900/70"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full rounded-xl border border-slate-300/30 bg-slate-100/80 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-300/30 bg-slate-100/80 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900/70"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting || !backendOnline}
            className="w-full rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="mt-4 border-t border-slate-700/30 pt-4">
          <button
            type="button"
            onClick={handleGuest}
            disabled={submitting}
            className="w-full rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-500 transition hover:bg-cyan-500/20 dark:text-cyan-300"
          >
            Continue as Guest (cookie session)
          </button>
        </div>
      </div>
    </div>
  );
}
