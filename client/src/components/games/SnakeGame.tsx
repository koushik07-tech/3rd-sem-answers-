import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { GameShell } from './GameShell';

type Point = { x: number; y: number };
const GRID = 20;

export default function SnakeGame() {
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<'start' | 'playing' | 'paused' | 'gameover'>('start');
  const [score, setScore] = useState(0);

  const snakeRef = useRef<Point[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const dirRef = useRef<Point>({ x: 1, y: 0 });
  const queueRef = useRef<Point[]>([]);
  const foodRef = useRef<Point>({ x: 14, y: 10 });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const spawnFood = useCallback((snake: Point[]): Point => {
    let candidate: Point = { x: 5, y: 5 };
    for (let tries = 0; tries < 200; tries++) {
      candidate = {
        x: Math.floor(Math.random() * GRID),
        y: Math.floor(Math.random() * GRID),
      };
      if (!snake.some((p) => p.x === candidate.x && p.y === candidate.y)) break;
    }
    return candidate;
  }, []);

  const resetGame = useCallback(() => {
    const initial = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    snakeRef.current = initial;
    dirRef.current = { x: 1, y: 0 };
    queueRef.current = [];
    foodRef.current = spawnFood(initial);
    setScore(0);
    setPhase('playing');
  }, [spawnFood]);

  const queueDirection = useCallback((next: Point) => {
    const lastPlanned = queueRef.current[queueRef.current.length - 1] ?? dirRef.current;
    if (lastPlanned.x + next.x === 0 && lastPlanned.y + next.y === 0) return;
    if (lastPlanned.x === next.x && lastPlanned.y === next.y) return;
    if (queueRef.current.length < 3) {
      queueRef.current.push(next);
    }
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (phase !== 'playing') return;
      const map: Record<string, Point> = {
        ArrowUp: { x: 0, y: -1 },
        w: { x: 0, y: -1 },
        W: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        s: { x: 0, y: 1 },
        S: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        a: { x: -1, y: 0 },
        A: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
        d: { x: 1, y: 0 },
        D: { x: 1, y: 0 },
      };
      const next = map[e.key];
      if (next) {
        e.preventDefault();
        queueDirection(next);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, queueDirection]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const cell = size / GRID;

    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(size, i * cell);
      ctx.stroke();
    }

    // Food
    const food = foodRef.current;
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Snake
    snakeRef.current.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#22d3ee' : '#7c5cff';
      ctx.fillRect(seg.x * cell + 1.5, seg.y * cell + 1.5, cell - 3, cell - 3);
    });
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      if (queueRef.current.length > 0) {
        dirRef.current = queueRef.current.shift()!;
      }
      const snake = snakeRef.current;
      const head = {
        x: snake[0].x + dirRef.current.x,
        y: snake[0].y + dirRef.current.y,
      };

      const hitWall = head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID;
      const willEat = head.x === foodRef.current.x && head.y === foodRef.current.y;
      const bodyToCheck = willEat ? snake : snake.slice(0, -1);
      const hitSelf = bodyToCheck.some((p) => p.x === head.x && p.y === head.y);

      if (hitWall || hitSelf) {
        setPhase('gameover');
        return;
      }

      const nextSnake = [head, ...snake];
      if (willEat) {
        soundFx.gamePoint(soundEnabled);
        foodRef.current = spawnFood(nextSnake);
        setScore((s) => s + 10);
      } else {
        nextSnake.pop();
      }
      snakeRef.current = nextSnake;
      draw();
    }, 115);

    return () => window.clearInterval(id);
  }, [phase, draw, soundEnabled, spawnFood]);

  return (
    <GameShell
      gameId="snake"
      title="Neon Snake"
      description="Collect lime nodes without hitting walls or your tail."
      controls="Use Arrow keys or WASD (or swipe / tap D-pad on mobile)."
      score={score}
      phase={phase}
      onStart={resetGame}
      onPauseToggle={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
      onRestart={resetGame}
    >
      <div
        className="flex flex-col items-center gap-3 p-3"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current || phase !== 'playing') return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            queueDirection(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
          } else {
            queueDirection(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
          }
        }}
      >
        <canvas
          ref={canvasRef}
          width={320}
          height={320}
          className="rounded-xl border border-cyan-500/30 shadow-glow-cyan"
        />

        {/* Touch D-Pad */}
        <div className="grid grid-cols-3 gap-1.5 sm:hidden">
          <div />
          <button
            type="button"
            onClick={() => queueDirection({ x: 0, y: -1 })}
            className="rounded-lg bg-slate-800 p-2 text-slate-200"
            aria-label="Move up"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => queueDirection({ x: -1, y: 0 })}
            className="rounded-lg bg-slate-800 p-2 text-slate-200"
            aria-label="Move left"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => queueDirection({ x: 0, y: 1 })}
            className="rounded-lg bg-slate-800 p-2 text-slate-200"
            aria-label="Move down"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => queueDirection({ x: 1, y: 0 })}
            className="rounded-lg bg-slate-800 p-2 text-slate-200"
            aria-label="Move right"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </GameShell>
  );
}
