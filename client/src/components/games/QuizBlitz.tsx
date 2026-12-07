import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Flame, Play, RotateCcw, X } from 'lucide-react';
import { api, isBackendAvailable } from '../../lib/api';
import { LOCAL_QUESTIONS, saveLocalLeaderboardScore } from '../../lib/localBank';
import { generateQuizBlitzItems, type QuizBlitzItem } from '../../lib/quizGenerator';
import { soundFx } from '../../lib/sound';
import { useAuthStore } from '../../store/useAuthStore';
import { useStudyStore } from '../../store/useStudyStore';

export default function QuizBlitz() {
  const completedIds = useStudyStore((s) => s.progress.completedIds);
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const applyGameXpUpdate = useStudyStore((s) => s.applyGameXpUpdate);
  const user = useAuthStore((s) => s.user);

  const [useSamplePool, setUseSamplePool] = useState(false);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [items, setItems] = useState<QuizBlitzItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const completedQuestions = useMemo(() => {
    const set = new Set(completedIds);
    return LOCAL_QUESTIONS.filter((q) => set.has(q.id));
  }, [completedIds]);

  const sourcePool =
    completedQuestions.length > 0 && !useSamplePool
      ? completedQuestions
      : LOCAL_QUESTIONS.slice(0, 6);

  const startBlitz = useCallback(() => {
    const deck = generateQuizBlitzItems(sourcePool, 12);
    setItems(deck);
    setIdx(0);
    setTimeLeft(30);
    setScore(0);
    setFeedback(null);
    setPhase('playing');
  }, [sourcePool]);

  const finishBlitz = useCallback(
    async (finalScore: number) => {
      setPhase('done');
      saveLocalLeaderboardScore(
        'quiz-blitz',
        finalScore,
        user?.id ?? 'unknown',
        user?.name ?? 'Student',
      );
      const online = await isBackendAvailable();
      if (online) {
        try {
          const res = await api.submitGameScore('quiz-blitz', finalScore);
          applyGameXpUpdate(res.totalXp, res.level, res.dailyGameXp);
        } catch {
          // offline mirror ok
        }
      }
    },
    [user?.id, user?.name, applyGameXpUpdate],
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          void finishBlitz(score);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, score, finishBlitz]);

  function answer(choice: boolean) {
    if (phase !== 'playing' || !items[idx]) return;
    const ok = items[idx].isTrue === choice;
    setFeedback(ok ? 'correct' : 'wrong');
    const nextScore = ok ? score + 20 : Math.max(0, score - 5);
    setScore(nextScore);
    if (ok) soundFx.gamePoint(soundEnabled);
    else soundFx.click(soundEnabled);

    window.setTimeout(() => {
      setFeedback(null);
      if (idx + 1 >= items.length) {
        void finishBlitz(nextScore);
      } else {
        setIdx((i) => i + 1);
      }
    }, 320);
  }

  return (
    <div className="sq-panel-solid border border-cyan-500/30 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/40 pb-3">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-amber-400" />
          <div>
            <h3 className="font-display text-base font-bold">Quiz Blitz (30s True / False)</h3>
            <p className="text-xs text-slate-400">
              Auto-generated from bold key terms in your completed answers.
            </p>
          </div>
        </div>
        <div className="font-mono text-xs text-cyan-300">
          {completedQuestions.length > 0
            ? `${completedQuestions.length} completed Qs in pool`
            : 'Using starter sample pool (complete questions to unlock yours)'}
        </div>
      </div>

      {phase === 'ready' && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <p className="max-w-md text-sm text-slate-300">
            30 seconds on the clock. Read each statement derived from key exam terms and tap{' '}
            <strong className="text-lime-400">True</strong> or{' '}
            <strong className="text-rose-400">False</strong>.
          </p>
          {completedQuestions.length > 0 && (
            <label className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              <input
                type="checkbox"
                checked={useSamplePool}
                onChange={(e) => setUseSamplePool(e.target.checked)}
              />
              Include starter sample questions too
            </label>
          )}
          <button
            type="button"
            onClick={startBlitz}
            className="mt-5 flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-glow"
          >
            <Play className="h-4 w-4" /> Start 30s Blitz
          </button>
        </div>
      )}

      {phase === 'playing' && items[idx] && (
        <div className="space-y-5 py-6">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-amber-300">Time: {timeLeft}s</span>
            <span className="text-slate-400">
              Card {idx + 1} / {items.length}
            </span>
            <span className="text-lime-300">Score: {score}</span>
          </div>

          <div
            className={`rounded-2xl border p-5 transition ${
              feedback === 'correct'
                ? 'border-lime-400 bg-lime-500/15'
                : feedback === 'wrong'
                  ? 'border-rose-400 bg-rose-500/15'
                  : 'border-slate-700 bg-slate-900/70'
            }`}
          >
            <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-cyan-400">
              {items[idx].questionTitle}
            </p>
            <p className="text-base font-medium text-white">{items[idx].statement}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => answer(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-lime-500/40 bg-lime-500/15 py-3 text-sm font-bold text-lime-300 hover:bg-lime-500/25"
            >
              <Check className="h-4 w-4" /> True
            </button>
            <button
              type="button"
              onClick={() => answer(false)}
              className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 py-3 text-sm font-bold text-rose-300 hover:bg-rose-500/25"
            >
              <X className="h-4 w-4" /> False
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">Blitz Complete</p>
          <p className="mt-1 font-display text-3xl font-bold text-white">{score} pts</p>
          <button
            type="button"
            onClick={startBlitz}
            className="mt-4 flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCcw className="h-4 w-4" /> Play Again
          </button>
        </div>
      )}
    </div>
  );
}
