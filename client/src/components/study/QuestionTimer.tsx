import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { soundFx } from '../../lib/sound';
import {
  getTimerElapsedMs,
  getTimerRemainingSeconds,
  useStudyStore,
} from '../../store/useStudyStore';
import { useUiStore } from '../../store/useUiStore';

interface QuestionTimerProps {
  questionId: string;
  suggestedMinutes: number;
  onMarkComplete: (elapsedSeconds: number) => void;
}

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function QuestionTimer({
  questionId,
  suggestedMinutes,
  onMarkComplete,
}: QuestionTimerProps) {
  const timer = useStudyStore((s) => s.questionTimers[questionId]);
  const ensureQuestionTimer = useStudyStore((s) => s.ensureQuestionTimer);
  const startQuestionTimer = useStudyStore((s) => s.startQuestionTimer);
  const pauseQuestionTimer = useStudyStore((s) => s.pauseQuestionTimer);
  const resetQuestionTimer = useStudyStore((s) => s.resetQuestionTimer);
  const addMinutesToQuestionTimer = useStudyStore((s) => s.addMinutesToQuestionTimer);
  const recordTimeSpent = useStudyStore((s) => s.recordTimeSpent);
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);

  const pushToast = useUiStore((s) => s.pushToast);
  const openBreakArcade = useUiStore((s) => s.openBreakArcade);

  const [, setTick] = useState(0);
  const firedEndRef = useRef<string | null>(null);
  const fired2xRef = useRef<string | null>(null);

  useEffect(() => {
    ensureQuestionTimer(questionId, suggestedMinutes);
    firedEndRef.current = null;
    fired2xRef.current = null;
  }, [questionId, suggestedMinutes, ensureQuestionTimer]);

  const status = timer?.status ?? 'idle';

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, [status]);

  // Periodically sync elapsed time to backend while studying
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const current = useStudyStore.getState().questionTimers[questionId];
      if (!current) return;
      const secs = Math.floor(getTimerElapsedMs(current, Date.now()) / 1000);
      if (secs > 0) void recordTimeSpent(questionId, secs);
    }, 15000);
    return () => window.clearInterval(id);
  }, [status, questionId, recordTimeSpent]);

  const activeTimer = timer ?? {
    status: 'idle' as const,
    durationSeconds: suggestedMinutes * 60,
    elapsedBeforeAnchorMs: 0,
    anchorMs: null,
  };

  const remainingSeconds = getTimerRemainingSeconds(activeTimer);
  const elapsedSeconds = Math.floor(getTimerElapsedMs(activeTimer) / 1000);
  const progressRatio =
    activeTimer.durationSeconds > 0
      ? Math.min(1, remainingSeconds / activeTimer.durationSeconds)
      : 0;

  // Trigger end-of-timer subtle pulse toast once per run
  useEffect(() => {
    if (status === 'running' && remainingSeconds === 0 && firedEndRef.current !== questionId) {
      firedEndRef.current = questionId;
      pauseQuestionTimer(questionId);
      soundFx.timerEnd(soundEnabled);

      pushToast(
        {
          title: 'Suggested study time reached',
          description: 'Great focus! Wrap up, extend, or take a quick brain break.',
          variant: 'timer',
          actions: [
            {
              label: 'Mark done',
              onClick: () => onMarkComplete(elapsedSeconds),
            },
            {
              label: 'Add 5 more minutes',
              onClick: () => {
                firedEndRef.current = null;
                addMinutesToQuestionTimer(questionId, 5);
                startQuestionTimer(questionId, suggestedMinutes);
              },
            },
            {
              label: 'Take a break',
              onClick: () => {
                pauseQuestionTimer(questionId);
                openBreakArcade({ game: 'hub', returnQuestionId: questionId, durationMinutes: 5 });
              },
            },
          ],
        },
        0,
      );
    }
  }, [
    status,
    remainingSeconds,
    questionId,
    pauseQuestionTimer,
    soundEnabled,
    pushToast,
    onMarkComplete,
    elapsedSeconds,
    addMinutesToQuestionTimer,
    startQuestionTimer,
    suggestedMinutes,
    openBreakArcade,
  ]);

  // Gentle 2x suggested time nudge
  useEffect(() => {
    if (
      status === 'running' &&
      elapsedSeconds >= suggestedMinutes * 60 * 2 &&
      fired2xRef.current !== questionId
    ) {
      fired2xRef.current = questionId;
      pushToast(
        {
          title: 'Try a 3-min game?',
          description: `You've spent over ${suggestedMinutes * 2} mins here. A quick reset can boost recall.`,
          variant: 'info',
          actions: [
            {
              label: 'Open Break Arcade (3m)',
              onClick: () => {
                pauseQuestionTimer(questionId);
                openBreakArcade({ game: 'hub', returnQuestionId: questionId, durationMinutes: 3 });
              },
            },
          ],
        },
        9000,
      );
    }
  }, [
    status,
    elapsedSeconds,
    suggestedMinutes,
    questionId,
    pushToast,
    pauseQuestionTimer,
    openBreakArcade,
  ]);

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <div
      className={`sq-panel flex flex-wrap items-center justify-between gap-3 p-3.5 transition ${
        remainingSeconds === 0 && activeTimer.elapsedBeforeAnchorMs > 0
          ? 'animate-pulse border-cyan-400/60'
          : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <svg width="64" height="64" className="-rotate-90">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              className="text-slate-300/35 dark:text-slate-700/70"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke={remainingSeconds <= 60 ? '#f59e0b' : '#22d3ee'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <span className="absolute font-mono text-xs font-bold">
            {formatMmSs(remainingSeconds)}
          </span>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Question Timer
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-300">
            Suggested: {suggestedMinutes} min · Elapsed: {formatMmSs(elapsedSeconds)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {status === 'running' ? (
          <button
            type="button"
            onClick={() => pauseQuestionTimer(questionId)}
            className="sq-focus-ring flex items-center gap-1.5 rounded-xl bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-400 hover:bg-amber-500/30"
          >
            <Pause className="h-3.5 w-3.5" /> Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={() => startQuestionTimer(questionId, suggestedMinutes)}
            className="sq-focus-ring flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <Play className="h-3.5 w-3.5" /> Start
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            firedEndRef.current = null;
            addMinutesToQuestionTimer(questionId, 5);
          }}
          className="sq-focus-ring flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-400 hover:bg-cyan-500/20"
        >
          <Plus className="h-3.5 w-3.5" /> 5 min
        </button>

        <button
          type="button"
          onClick={() => {
            firedEndRef.current = null;
            fired2xRef.current = null;
            resetQuestionTimer(questionId, suggestedMinutes);
          }}
          aria-label="Reset question timer"
          className="sq-focus-ring rounded-xl border border-slate-500/30 p-1.5 text-slate-400 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
