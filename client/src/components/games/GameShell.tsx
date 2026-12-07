import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import { api, isBackendAvailable } from '../../lib/api';
import { getLocalLeaderboard, saveLocalLeaderboardScore } from '../../lib/localBank';
import { soundFx } from '../../lib/sound';
import { useAuthStore } from '../../store/useAuthStore';
import { useStudyStore } from '../../store/useStudyStore';
import type { GameId } from '../../types';

interface GameShellProps {
  gameId: GameId;
  title: string;
  description: string;
  controls: string;
  score: number;
  phase: 'start' | 'playing' | 'paused' | 'gameover';
  onStart: () => void;
  onPauseToggle: () => void;
  onRestart: () => void;
  children: ReactNode;
}

export function GameShell({
  gameId,
  title,
  description,
  controls,
  score,
  phase,
  onStart,
  onPauseToggle,
  onRestart,
  children,
}: GameShellProps) {
  const user = useAuthStore((s) => s.user);
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const updateSettings = useStudyStore((s) => s.updateSettings);
  const applyGameXpUpdate = useStudyStore((s) => s.applyGameXpUpdate);
  const dailyGameXp = useStudyStore((s) => s.progress.dailyGameXp);

  const [bestScore, setBestScore] = useState<number>(() => {
    return getLocalLeaderboard(gameId, user?.id).personalBests[gameId] ?? 0;
  });
  const [lastXpAwarded, setLastXpAwarded] = useState<number | null>(null);
  const submittedForRoundRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const online = await isBackendAvailable();
      if (!online) return;
      try {
        const res = await api.getLeaderboard(gameId);
        if (mounted && res.personalBests[gameId] !== undefined) {
          setBestScore((prev) => Math.max(prev, res.personalBests[gameId]));
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, [gameId]);

  useEffect(() => {
    if (phase === 'playing') {
      submittedForRoundRef.current = false;
      setLastXpAwarded(null);
      return;
    }

    if (phase === 'gameover' && !submittedForRoundRef.current) {
      submittedForRoundRef.current = true;
      soundFx.gameOver(soundEnabled);
      setBestScore((prev) => Math.max(prev, score));
      saveLocalLeaderboardScore(
        gameId,
        score,
        user?.id ?? 'unknown',
        user?.name ?? 'Student',
      );

      (async () => {
        const online = await isBackendAvailable();
        if (!online) return;
        try {
          const res = await api.submitGameScore(gameId, score);
          setLastXpAwarded(res.xpAwarded);
          applyGameXpUpdate(res.totalXp, res.level, res.dailyGameXp);
        } catch {
          // offline fallback already stored locally
        }
      })();
    }
  }, [phase, score, gameId, user?.id, user?.name, soundEnabled, applyGameXpUpdate]);

  return (
    <div className="sq-panel-solid flex flex-col gap-3 border border-violet-500/30 p-4">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/40 pb-3">
        <div>
          <h3 className="font-display text-base font-bold">{title}</h3>
          <p className="text-xs text-slate-400">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg bg-violet-500/15 px-2.5 py-1 font-mono text-xs font-bold text-violet-300">
            Score: {score}
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
            <Trophy className="h-3.5 w-3.5" /> {Math.max(bestScore, score)}
          </div>
          <div
            className="hidden items-center gap-1 rounded-lg bg-lime-500/15 px-2.5 py-1 font-mono text-xs text-lime-300 sm:flex"
            title="Daily mini-game XP cap"
          >
            <Zap className="h-3.5 w-3.5" /> {dailyGameXp}/60 XP
          </div>

          {phase === 'playing' || phase === 'paused' ? (
            <button
              type="button"
              onClick={onPauseToggle}
              className="rounded-lg border border-slate-600 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
              aria-label={phase === 'paused' ? 'Resume game' : 'Pause game'}
            >
              {phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          ) : null}

          <button
            type="button"
            onClick={onRestart}
            className="rounded-lg border border-slate-600 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
            aria-label="Restart game"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !soundEnabled })}
            className="rounded-lg border border-slate-600 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
            aria-label={soundEnabled ? 'Mute game audio' : 'Enable game audio'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Game stage */}
      <div className="relative flex min-h-[340px] w-full items-center justify-center overflow-hidden rounded-xl bg-slate-950/80">
        {children}

        {phase === 'start' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/85 p-6 text-center backdrop-blur-sm">
            <h4 className="font-display text-xl font-bold text-white">{title}</h4>
            <p className="mt-2 max-w-sm text-xs text-slate-300">{controls}</p>
            <button
              type="button"
              onClick={onStart}
              className="mt-5 flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:scale-105"
            >
              <Play className="h-4 w-4" /> Start Game
            </button>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/75 p-6 text-center backdrop-blur-sm">
            <p className="font-display text-lg font-bold text-cyan-300">Paused</p>
            <button
              type="button"
              onClick={onPauseToggle}
              className="mt-3 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            >
              Resume
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/85 p-6 text-center backdrop-blur-sm">
            <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">Run Complete</p>
            <p className="mt-1 font-display text-3xl font-bold text-white">{score} pts</p>
            {lastXpAwarded !== null && (
              <p className="mt-1 text-xs font-semibold text-lime-400">
                +{lastXpAwarded} XP earned {lastXpAwarded === 0 ? '(daily game cap reached)' : ''}
              </p>
            )}
            <button
              type="button"
              onClick={onRestart}
              className="mt-4 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500"
            >
              <RotateCcw className="h-4 w-4" /> Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
