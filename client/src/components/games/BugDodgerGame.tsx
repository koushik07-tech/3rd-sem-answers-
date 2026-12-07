import { useCallback, useEffect, useRef, useState } from 'react';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { GameShell } from './GameShell';

interface Pipe {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
}

const W = 420;
const H = 300;

export default function BugDodgerGame() {
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'start' | 'playing' | 'paused' | 'gameover'>('start');
  const [score, setScore] = useState(0);

  const birdRef = useRef({ y: H / 2, vy: 0 });
  const pipesRef = useRef<Pipe[]>([]);
  const scrollRef = useRef(0);

  const resetGame = useCallback(() => {
    birdRef.current = { y: H / 2, vy: 0 };
    pipesRef.current = [
      { x: W + 60, gapY: 140, gapH: 96, passed: false },
      { x: W + 240, gapY: 170, gapH: 94, passed: false },
    ];
    scrollRef.current = 0;
    setScore(0);
    setPhase('playing');
  }, []);

  const flap = useCallback(() => {
    if (phase !== 'playing') return;
    birdRef.current.vy = -5.4;
    soundFx.click(soundEnabled);
  }, [phase, soundEnabled]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase !== 'playing') return;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        flap();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, flap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const renderFrame = () => {
      // Parallax sky
      ctx.fillStyle = '#070b18';
      ctx.fillRect(0, 0, W, H);

      // Layer 1: distant stars
      ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 53 - scrollRef.current * 0.3) % W + W) % W;
        const sy = (i * 31) % (H - 80);
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Layer 2: 3D-ish parallax cyber skyline
      ctx.fillStyle = 'rgba(124, 92, 255, 0.18)';
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 64 - scrollRef.current * 0.7) % (W + 64) + (W + 64)) % (W + 64) - 64;
        const bh = 45 + ((i * 29) % 75);
        ctx.fillRect(bx, H - bh, 42, bh);
      }

      // Update physics if playing
      if (phase === 'playing') {
        scrollRef.current += 2.2;
        birdRef.current.vy += 0.28;
        birdRef.current.y += birdRef.current.vy;

        const birdX = 88;
        const birdR = 11;

        if (birdRef.current.y - birdR < 0 || birdRef.current.y + birdR > H) {
          setPhase('gameover');
        }

        for (const p of pipesRef.current) {
          p.x -= 2.3;
          if (!p.passed && p.x + 38 < birdX) {
            p.passed = true;
            soundFx.gamePoint(soundEnabled);
            setScore((s) => s + 10);
          }

          const topH = p.gapY - p.gapH / 2;
          const botY = p.gapY + p.gapH / 2;
          const inX = birdX + birdR > p.x && birdX - birdR < p.x + 38;
          if (inX && (birdRef.current.y - birdR < topH || birdRef.current.y + birdR > botY)) {
            setPhase('gameover');
          }
        }

        if (pipesRef.current[0].x < -50) {
          pipesRef.current.shift();
          const lastX = pipesRef.current[pipesRef.current.length - 1].x;
          pipesRef.current.push({
            x: lastX + 185,
            gapY: 75 + Math.random() * (H - 150),
            gapH: 92,
            passed: false,
          });
        }
      }

      // Draw bug firewall gates
      for (const p of pipesRef.current) {
        const topH = p.gapY - p.gapH / 2;
        const botY = p.gapY + p.gapH / 2;

        ctx.fillStyle = '#ef4444';
        ctx.fillRect(p.x, 0, 38, topH);
        ctx.fillRect(p.x, botY, 38, H - botY);

        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(p.x + 4, Math.max(0, topH - 10), 30, 8);
        ctx.fillRect(p.x + 4, botY + 2, 30, 8);
      }

      // Draw player node
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(88, birdRef.current.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.arc(92, birdRef.current.y - 3, 4, 0, Math.PI * 2);
      ctx.fill();

      if (phase === 'playing') {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase, soundEnabled]);

  return (
    <GameShell
      gameId="bug-dodger"
      title="Bug Dodger"
      description="Pilot your packet past red firewall bug gates."
      controls="Press Space / Up Arrow or tap/click the canvas to boost."
      score={score}
      phase={phase}
      onStart={resetGame}
      onPauseToggle={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
      onRestart={resetGame}
    >
      <div className="p-3">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onClick={flap}
          className="max-w-full cursor-pointer rounded-xl border border-cyan-500/30"
        />
      </div>
    </GameShell>
  );
}
