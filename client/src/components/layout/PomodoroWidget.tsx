import { useEffect, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { soundFx } from '../../lib/sound';
import { getTimerRemainingSeconds, useStudyStore } from '../../store/useStudyStore';
import { useUiStore } from '../../store/useUiStore';

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PomodoroWidget() {
  const pomodoro = useStudyStore((s) => s.pomodoroTimer);
  const startPomodoro = useStudyStore((s) => s.startPomodoro);
  const pausePomodoro = useStudyStore((s) => s.pausePomodoro);
  const resetPomodoro = useStudyStore((s) => s.resetPomodoro);
  const pauseQuestionTimer = useStudyStore((s) => s.pauseQuestionTimer);
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const breakModalOpen = useUiStore((s) => s.breakModalOpen);
  const openBreakArcade = useUiStore((s) => s.openBreakArcade);
  const location = useLocation();

  const [, setTick] = useState(0);

  useEffect(() => {
    if (pomodoro.status !== 'running') return;
    const id = window.setInterval(() => setTick((t) => t + 1), 500);
    return () => window.clearInterval(id);
  }, [pomodoro.status]);

  const remaining = getTimerRemainingSeconds(pomodoro);

  useEffect(() => {
    if (pomodoro.status === 'running' && remaining === 0 && !breakModalOpen) {
      pausePomodoro();
      resetPomodoro();
      soundFx.timerEnd(soundEnabled);
      const match = location.pathname.match(/^\/q\/([^/]+)$/);
      const activeQ = match ? match[1] : null;
      if (activeQ) pauseQuestionTimer(activeQ);
      openBreakArcade({ game: 'hub', returnQuestionId: activeQ, durationMinutes: 5 });
    }
  }, [
    remaining,
    pomodoro.status,
    breakModalOpen,
    pausePomodoro,
    resetPomodoro,
    soundEnabled,
    location.pathname,
    pauseQuestionTimer,
    openBreakArcade,
  ]);

  const pct =
    pomodoro.durationSeconds > 0
      ? Math.round(((pomodoro.durationSeconds - remaining) / pomodoro.durationSeconds) * 100)
      : 0;

  return (
    <div className="sq-panel p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-500 dark:text-cyan-300">
          <Timer className="h-3.5 w-3.5" />
          Focus Cycle
        </div>
        <span className="font-mono text-sm font-bold">{formatMmSs(remaining)}</span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-300/40 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        {pomodoro.status === 'running' ? (
          <button
            type="button"
            onClick={pausePomodoro}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-800/70 px-2 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Pause className="h-3 w-3" /> Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={startPomodoro}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-violet-600/90 px-2 py-1 text-xs font-medium text-white hover:bg-violet-500"
          >
            <Play className="h-3 w-3" /> Focus
          </button>
        )}
        <button
          type="button"
          onClick={resetPomodoro}
          aria-label="Reset focus timer"
          className="rounded-lg border border-slate-500/30 p-1.5 text-slate-400 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            const match = location.pathname.match(/^\/q\/([^/]+)$/);
            const activeQ = match ? match[1] : null;
            if (activeQ) pauseQuestionTimer(activeQ);
            openBreakArcade({ game: 'hub', returnQuestionId: activeQ, durationMinutes: 5 });
          }}
          title="Take a 5-min Break Arcade session"
          className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-1.5 text-cyan-400 hover:bg-cyan-500/20"
          aria-label="Take a break"
        >
          <Coffee className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
