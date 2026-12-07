import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Calendar, Flame, Play, Sparkles, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Skeleton } from '../components/common/Skeleton';
import { SubjectCard3D } from '../components/three/SubjectCard3D';
import { useStudyStore } from '../store/useStudyStore';

const HeroPlanet = lazy(() => import('../components/three/HeroPlanet'));
const TowerOfMarks = lazy(() => import('../components/three/TowerOfMarks'));

function AnimatedNumber({ target }: { target: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = display;
    const diff = target - start;
    if (diff === 0) return;
    const startTime = performance.now();
    const duration = 450;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      setDisplay(Math.round(start + diff * t));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span>{display}</span>;
}

export default function DashboardPage() {
  const subjects = useStudyStore((s) => s.subjects);
  const questions = useStudyStore((s) => s.questions);
  const progress = useStudyStore((s) => s.progress);
  const lastVisitedQuestionId = useStudyStore((s) => s.lastVisitedQuestionId);
  const loadingSubjects = useStudyStore((s) => s.loadingSubjects);

  const completedSet = useMemo(() => new Set(progress.completedIds), [progress.completedIds]);
  const marksCovered = progress.completedIds.length * 15;
  const xpIntoLevel = progress.xp % 100;

  const continueTargetId = useMemo(() => {
    if (lastVisitedQuestionId && !completedSet.has(lastVisitedQuestionId)) {
      return lastVisitedQuestionId;
    }
    const firstPending = questions.find((q) => !completedSet.has(q.id));
    return firstPending?.id ?? lastVisitedQuestionId ?? questions[0]?.id ?? 'node-01';
  }, [lastVisitedQuestionId, questions, completedSet]);

  // Build 84-day (12-week) activity heatmap
  const calendarDays = useMemo(() => {
    const map = new Map(progress.studyDays.map((d) => [d.date, d]));
    const days: Array<{ date: string; count: number; mins: number }> = [];
    const now = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      const log = map.get(key);
      days.push({
        date: key,
        count: log?.questionsCompleted ?? 0,
        mins: Math.round((log?.secondsStudied ?? 0) / 60),
      });
    }
    return days;
  }, [progress.studyDays]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Hero section */}
      <section className="sq-panel relative overflow-hidden p-5 sm:p-7">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-400 dark:text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Sem 3 End-Sem Command Center · 45 Questions
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Master all <span className="text-cyan-400">675 marks</span> without PDF fatigue.
            </h1>

            <p className="max-w-xl text-sm text-slate-600 dark:text-slate-300">
              Step-by-step markdown reveals, timestamp-accurate question timers, static sample-case
              checks, and a Break Arcade when your brain needs a reset.
            </p>

            {/* Primary stats */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-slate-500/20 bg-slate-200/40 p-3 dark:bg-slate-900/60">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Marks Covered</p>
                <p className="mt-1 font-mono text-lg font-bold text-lime-500 dark:text-lime-400 sm:text-xl">
                  <AnimatedNumber target={marksCovered} /> / 675
                </p>
              </div>
              <div className="rounded-xl border border-slate-500/20 bg-slate-200/40 p-3 dark:bg-slate-900/60">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Level &amp; XP</p>
                <p className="mt-1 flex items-center gap-1 font-mono text-lg font-bold text-violet-400 sm:text-xl">
                  <Zap className="h-4 w-4" /> Lv.{progress.level} ({progress.xp})
                </p>
              </div>
              <div className="rounded-xl border border-slate-500/20 bg-slate-200/40 p-3 dark:bg-slate-900/60">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Daily Streak</p>
                <p className="mt-1 flex items-center gap-1 font-mono text-lg font-bold text-amber-400 sm:text-xl">
                  <Flame className="h-4 w-4" /> {progress.streak} days
                </p>
              </div>
            </div>

            {/* Level progress bar */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>Level {progress.level} progress</span>
                <span>{xpIntoLevel} / 100 XP to next level</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-300/40 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${xpIntoLevel}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to={`/q/${continueTargetId}`}
                className="sq-focus-ring inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-3 text-sm font-bold text-white shadow-glow transition hover:scale-[1.02]"
              >
                <Play className="h-4 w-4" />
                Continue where you left off
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/library"
                className="sq-focus-ring inline-flex items-center gap-2 rounded-xl border border-slate-500/30 px-4 py-3 text-sm font-semibold hover:border-cyan-400/60"
              >
                <BookOpen className="h-4 w-4 text-cyan-400" />
                Browse all 45 questions
              </Link>
            </div>
          </div>

          <div className="h-56 w-full sm:h-64 lg:col-span-5 lg:h-72">
            <Suspense fallback={<Skeleton className="h-full w-full rounded-2xl" />}>
              <HeroPlanet />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 3D Subject Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Subjects</h2>
          <span className="font-mono text-xs text-slate-400">Hover to tilt · Click to filter</span>
        </div>

        {loadingSubjects && subjects.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-36 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {subjects.map((subj) => (
              <SubjectCard3D
                key={subj.name}
                name={subj.name}
                count={subj.count}
                completedCount={subj.completedCount}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3D Tower of Marks + Heat-map */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">3D Tower of Marks</h2>
            <span className="font-mono text-xs text-lime-400">45 blocks × 15 marks</span>
          </div>
          <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
            <TowerOfMarks />
          </Suspense>
        </div>

        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Calendar className="h-4 w-4 text-cyan-400" />
              Study Heat-Map
            </h2>
            <span className="font-mono text-xs text-slate-400">Last 12 weeks</span>
          </div>

          <div className="sq-panel flex h-72 flex-col justify-between p-4 sm:h-80">
            <div className="grid grid-cols-12 gap-1.5">
              {calendarDays.map((day) => {
                const active = day.count > 0 || day.mins > 0;
                const intensity =
                  day.count >= 3
                    ? 'bg-lime-400 border-lime-300'
                    : day.count >= 1
                      ? 'bg-cyan-400/80 border-cyan-300'
                      : day.mins > 0
                        ? 'bg-violet-500/70 border-violet-400'
                        : 'bg-slate-300/30 border-slate-500/20 dark:bg-slate-800/70';

                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${day.count} completed, ${day.mins}m studied`}
                    className={`aspect-square rounded border ${intensity} ${
                      active ? 'shadow-sm' : ''
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-500/20 pt-3 text-xs text-slate-400">
              <span>{progress.studyDays.length} active study days</span>
              <div className="flex items-center gap-1.5">
                <span>Less</span>
                <span className="h-3 w-3 rounded bg-slate-800" />
                <span className="h-3 w-3 rounded bg-violet-500/70" />
                <span className="h-3 w-3 rounded bg-cyan-400/80" />
                <span className="h-3 w-3 rounded bg-lime-400" />
                <span>More</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
