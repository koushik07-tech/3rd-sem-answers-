import { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowLeft, Clock, Gamepad2, Trophy, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api, isBackendAvailable } from '../../lib/api';
import { getLocalLeaderboard } from '../../lib/localBank';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { useUiStore } from '../../store/useUiStore';
import type { GameId, LeaderboardEntry } from '../../types';
import { Skeleton } from '../common/Skeleton';

const SnakeGame = lazy(() => import('./SnakeGame'));
const Game2048 = lazy(() => import('./Game2048'));
const MemoryMatchGame = lazy(() => import('./MemoryMatchGame'));
const TypingSprintGame = lazy(() => import('./TypingSprintGame'));
const BugDodgerGame = lazy(() => import('./BugDodgerGame'));
const BlockStack3D = lazy(() => import('./BlockStack3D'));
const QuizBlitz = lazy(() => import('./QuizBlitz'));

const GAME_CATALOG: Array<{
  id: GameId;
  name: string;
  tag: string;
  blurb: string;
}> = [
  { id: 'snake', name: 'Neon Snake', tag: 'Canvas', blurb: 'Classic arcade grid' },
  { id: '2048', name: '2048 Matrix', tag: 'Puzzle', blurb: 'Merge powers of 2' },
  { id: 'memory', name: 'Memory Match', tag: 'Brain', blurb: '8 tech emoji pairs' },
  { id: 'typing', name: 'Typing Sprint', tag: 'Revision', blurb: 'Real exam code & terms' },
  { id: 'bug-dodger', name: 'Bug Dodger', tag: 'Parallax', blurb: 'Flappy packet dodger' },
  { id: 'block-stack', name: '3D Block Stack', tag: 'Three.js', blurb: 'Stack 3D neon slabs' },
  { id: 'quiz-blitz', name: 'Quiz Blitz', tag: '30s T/F', blurb: 'From completed answers' },
];

export function ArcadeContent({
  activeTab,
  onSelectTab,
}: {
  activeTab: GameId | 'hub' | 'leaderboard';
  onSelectTab: (tab: GameId | 'hub' | 'leaderboard') => void;
}) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [personalBests, setPersonalBests] = useState<Record<string, number>>({});
  const [filterGame, setFilterGame] = useState<string>('');

  useEffect(() => {
    if (activeTab !== 'leaderboard') return;
    let mounted = true;
    (async () => {
      const online = await isBackendAvailable();
      if (!online) {
        const local = getLocalLeaderboard(filterGame || undefined);
        if (mounted) {
          setLeaderboard(local.entries);
          setPersonalBests(local.personalBests);
        }
        return;
      }
      try {
        const res = await api.getLeaderboard(filterGame || undefined);
        if (mounted) {
          setLeaderboard(res.entries);
          setPersonalBests(res.personalBests);
        }
      } catch {
        const local = getLocalLeaderboard(filterGame || undefined);
        if (mounted) {
          setLeaderboard(local.entries);
          setPersonalBests(local.personalBests);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [activeTab, filterGame]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('hub')}
          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === 'hub'
              ? 'bg-violet-600 text-white'
              : 'border border-slate-500/30 text-slate-300 hover:border-cyan-400'
          }`}
        >
          All Games
        </button>
        {GAME_CATALOG.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => onSelectTab(g.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === g.id
                ? 'bg-cyan-500 text-slate-950'
                : 'border border-slate-500/30 text-slate-300 hover:border-violet-400'
            }`}
          >
            {g.name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onSelectTab('leaderboard')}
          className={`ml-auto flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === 'leaderboard'
              ? 'bg-amber-400 text-slate-950'
              : 'border border-amber-500/40 text-amber-300 hover:bg-amber-500/15'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" /> Leaderboard
        </button>
      </div>

      {activeTab === 'hub' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAME_CATALOG.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectTab(g.id)}
              className="sq-panel group flex flex-col items-start justify-between gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:border-cyan-400/60"
            >
              <div className="flex w-full items-center justify-between">
                <Gamepad2 className="h-5 w-5 text-violet-400 group-hover:text-cyan-400" />
                <span className="rounded-md bg-violet-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                  {g.tag}
                </span>
              </div>
              <div>
                <h4 className="font-display text-base font-bold group-hover:text-cyan-300">
                  {g.name}
                </h4>
                <p className="mt-0.5 text-xs text-slate-400">{g.blurb}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <div className="sq-panel-solid space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold">Arcade High Scores</h3>
            <select
              value={filterGame}
              onChange={(e) => setFilterGame(e.target.value)}
              className="rounded-xl border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs text-white"
              aria-label="Filter leaderboard by game"
            >
              <option value="">All games</option>
              {GAME_CATALOG.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {Object.keys(personalBests).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(personalBests).map(([g, best]) => (
                <span
                  key={g}
                  className="rounded-lg border border-lime-500/30 bg-lime-500/10 px-2.5 py-1 font-mono text-xs text-lime-300"
                >
                  Your best ({g}): {best}
                </span>
              ))}
            </div>
          )}

          {leaderboard.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No scores recorded yet. Play any game to claim #1!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-700 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">Game</th>
                    <th className="py-2 text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((entry, idx) => (
                    <tr key={`${entry.id}-${idx}`} className="border-t border-slate-800/70">
                      <td className="py-2 pr-3 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-2 pr-3 font-medium">
                        {entry.name}{' '}
                        {entry.isGuest && (
                          <span className="text-[10px] text-slate-500">(guest)</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 font-mono text-cyan-300">{entry.game}</td>
                      <td className="py-2 text-right font-mono font-bold text-lime-300">
                        {entry.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab !== 'hub' && activeTab !== 'leaderboard' && (
        <Suspense fallback={<Skeleton className="h-[380px] w-full" />}>
          {activeTab === 'snake' && <SnakeGame />}
          {activeTab === '2048' && <Game2048 />}
          {activeTab === 'memory' && <MemoryMatchGame />}
          {activeTab === 'typing' && <TypingSprintGame />}
          {activeTab === 'bug-dodger' && <BugDodgerGame />}
          {activeTab === 'block-stack' && <BlockStack3D />}
          {activeTab === 'quiz-blitz' && <QuizBlitz />}
        </Suspense>
      )}
    </div>
  );
}

export function BreakArcadeModal() {
  const open = useUiStore((s) => s.breakModalOpen);
  const breakEndsAtMs = useUiStore((s) => s.breakEndsAtMs);
  const returnQuestionId = useUiStore((s) => s.returnQuestionId);
  const closeBreakArcade = useUiStore((s) => s.closeBreakArcade);
  const pushToast = useUiStore((s) => s.pushToast);
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const navigate = useNavigate();

  const [tab, setTab] = useState<GameId | 'hub' | 'leaderboard'>('hub');
  const [remainingSec, setRemainingSec] = useState(300);

  useEffect(() => {
    if (!open || !breakEndsAtMs) return;
    const update = () => {
      const rem = Math.max(0, Math.ceil((breakEndsAtMs - Date.now()) / 1000));
      setRemainingSec(rem);
      if (rem === 0) {
        soundFx.timerEnd(soundEnabled);
        closeBreakArcade();
        pushToast({
          title: 'Break complete — back to studying!',
          description: returnQuestionId
            ? 'Your question timer stayed paused so you can resume smoothly.'
            : 'Ready for the next focus sprint.',
          variant: 'info',
        });
        if (returnQuestionId) {
          navigate(`/q/${returnQuestionId}`);
        }
      }
    };
    update();
    const id = window.setInterval(update, 500);
    return () => window.clearInterval(id);
  }, [open, breakEndsAtMs, closeBreakArcade, navigate, pushToast, returnQuestionId, soundEnabled]);

  if (!open) return null;

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-[#070b18]/95 p-4 backdrop-blur-xl sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Break Arcade"
    >
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/30 bg-slate-900/80 px-4 py-3">
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5 text-lime-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">Break Arcade</h2>
              <p className="text-xs text-slate-400">
                Recharge for a few minutes. Your study timer stays paused.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-sm font-bold text-cyan-300">
              <Clock className="h-4 w-4" />
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>

            <button
              type="button"
              onClick={() => {
                closeBreakArcade();
                if (returnQuestionId) navigate(`/q/${returnQuestionId}`);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500"
            >
              <ArrowLeft className="h-4 w-4" /> Return to Study
            </button>
          </div>
        </div>

        <ArcadeContent activeTab={tab} onSelectTab={setTab} />
      </div>
    </div>
  );
}
