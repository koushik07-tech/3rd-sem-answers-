import { useMemo, useState, type FormEvent } from 'react';
import { Building2, Eye, EyeOff, GraduationCap, Loader2, Lock, Mail, User } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuthStore } from '../store/useAuthStore';
import { useStudyStore } from '../store/useStudyStore';
import { useUiStore } from '../store/useUiStore';

interface LocationState {
  from?: { pathname: string; search?: string };
}

function getPasswordStrength(pw: string): {
  score: number;
  label: string;
  barColor: string;
} {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-zA-Z]/.test(pw) && /\d/.test(pw)) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw) || pw.length >= 12) score++;

  if (score <= 1) return { score, label: 'Weak', barColor: 'bg-rose-500' };
  if (score === 2) return { score, label: 'Fair', barColor: 'bg-amber-400' };
  if (score === 3) return { score, label: 'Good', barColor: 'bg-cyan-400' };
  return { score, label: 'Strong', barColor: 'bg-lime-400' };
}

export default function RegisterPage() {
  const user = useAuthStore((s) => s.user);
  const register = useAuthStore((s) => s.register);
  const hydrateAll = useStudyStore((s) => s.hydrateAll);
  const pushToast = useUiStore((s) => s.pushToast);

  const navigate = useNavigate();
  const location = useLocation();
  const fromState = (location.state as LocationState | null)?.from;
  const redirectTarget = fromState
    ? `${fromState.pathname}${fromState.search ?? ''}`
    : '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [college, setCollege] = useState('');
  const [semester, setSemester] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  if (user) {
    return <Navigate to={redirectTarget} replace />;
  }

  function validateClient(): boolean {
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      errs.password = 'Use at least 8 characters with at least one letter and one number.';
    }
    if (confirmPassword !== password) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      const created = await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        college: college.trim(),
        semester: semester.trim(),
      });
      await hydrateAll();
      pushToast({
        title: `Welcome to StudyQuest, ${created.name}!`,
        description: 'Your personal 675-mark tracker is ready.',
        variant: 'success',
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create account"
      subtitle="Track your XP, streaks, bookmarks, and exam readiness across sessions."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-slate-300">
            Full name *
          </label>
          <div className="relative">
            <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Asha Kulkarni"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/85 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-cyan-400"
            />
          </div>
          {fieldErrors.name && <p className="mt-1 text-xs text-rose-400">{fieldErrors.name}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-slate-300">
            Email address *
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="asha@college.edu"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/85 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-cyan-400"
            />
          </div>
          {fieldErrors.email && <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-slate-300">
            Password *
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, letters & numbers"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/85 py-2.5 pl-9 pr-10 text-sm text-white outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-2.5 rounded p-0.5 text-slate-400 hover:text-cyan-300"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {password.length > 0 && (
            <div className="mt-1.5 space-y-1">
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full transition-all ${
                      strength.score >= step ? strength.barColor : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
              <p className="font-mono text-[11px] text-slate-400">
                Strength: <span className="text-slate-200">{strength.label}</span>
              </p>
            </div>
          )}
          {fieldErrors.password && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.password}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium text-slate-300">
            Confirm password *
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              id="reg-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full rounded-xl border border-slate-700 bg-slate-900/85 py-2.5 pl-9 pr-10 text-sm text-white outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-3 top-2.5 rounded p-0.5 text-slate-400 hover:text-cyan-300"
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="reg-college" className="mb-1 block text-xs font-medium text-slate-400">
              College (optional)
            </label>
            <div className="relative">
              <Building2 className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <input
                id="reg-college"
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="Yenepoya"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/85 py-2 pl-8 pr-2.5 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
          </div>
          <div>
            <label htmlFor="reg-semester" className="mb-1 block text-xs font-medium text-slate-400">
              Semester (optional)
            </label>
            <div className="relative">
              <GraduationCap className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <input
                id="reg-semester"
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="3rd Sem"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/85 py-2 pl-8 pr-2.5 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        </div>

        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
          >
            {serverError}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-2.5 text-sm font-bold text-white shadow-glow transition hover:brightness-110 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Creating account...' : 'Create Account & Start Studying'}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-400">
        Already have an account?{' '}
        <Link
          to="/login"
          state={{ from: fromState }}
          className="font-semibold text-cyan-300 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
