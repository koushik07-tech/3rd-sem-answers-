import { useEffect, useState } from 'react';
import { Bug, Home, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [bugPos, setBugPos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPlaying(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing]);

  function squashBug() {
    if (!playing) return;
    setScore((s) => s + 1);
    setBugPos({
      x: 12 + Math.floor(Math.random() * 76),
      y: 16 + Math.floor(Math.random() * 68),
    });
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-10 text-center">
      <div className="font-mono text-6xl font-bold text-cyan-400">404</div>
      <h1 className="font-display text-2xl font-bold">Route escaped the syllabus!</h1>
      <p className="text-sm text-slate-400">
        While you&apos;re here, squash as many 404 Glitch Bugs as you can in 15 seconds.
      </p>

      <div className="sq-panel relative h-56 w-full overflow-hidden border border-violet-500/30 bg-slate-950/80">
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 font-mono text-xs text-slate-300">
          <span>Squashed: {score}</span>
          <span>Time: {timeLeft}s</span>
        </div>

        {playing ? (
          <button
            type="button"
            onClick={squashBug}
            style={{ left: `${bugPos.x}%`, top: `${bugPos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500/20 p-3 text-rose-400 transition hover:scale-110"
            aria-label="Squash 404 bug"
          >
            <Bug className="h-6 w-6" />
          </button>
        ) : (
          <div className="flex h-44 flex-col items-center justify-center gap-2">
            {score > 0 && (
              <p className="font-mono text-sm font-bold text-lime-400">
                Final score: {score} bugs squashed!
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setScore(0);
                setTimeLeft(15);
                setPlaying(true);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Play className="h-3.5 w-3.5" /> {score > 0 ? 'Play Again' : 'Start Bug Hunt'}
            </button>
          </div>
        )}
      </div>

      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white"
      >
        <Home className="h-4 w-4" /> Back to Dashboard
      </Link>
    </div>
  );
}
