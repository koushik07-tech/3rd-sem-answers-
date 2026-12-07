import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { GameShell } from './GameShell';

type Grid = number[][];
type Dir = 'up' | 'down' | 'left' | 'right';

function emptyGrid(): Grid {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandomTile(grid: Grid): Grid {
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return grid;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  const copy = grid.map((row) => [...row]);
  copy[r][c] = Math.random() < 0.9 ? 2 : 4;
  return copy;
}

function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const nonZero = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      out.push(merged);
      gained += merged;
      i += 1;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained };
}

function rotateCW(grid: Grid): Grid {
  const res = emptyGrid();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      res[c][3 - r] = grid[r][c];
    }
  }
  return res;
}

function hasMoves(grid: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) return true;
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
    }
  }
  return false;
}

const TILE_COLORS: Record<number, string> = {
  0: 'bg-slate-900/70 text-transparent',
  2: 'bg-slate-800 text-slate-100',
  4: 'bg-slate-700 text-cyan-200',
  8: 'bg-violet-700 text-white',
  16: 'bg-violet-600 text-white',
  32: 'bg-cyan-600 text-white',
  64: 'bg-cyan-500 text-slate-950',
  128: 'bg-lime-500 text-slate-950',
  256: 'bg-lime-400 text-slate-950',
  512: 'bg-amber-400 text-slate-950',
  1024: 'bg-amber-300 text-slate-950',
  2048: 'bg-gradient-to-br from-violet-500 to-lime-400 text-white',
};

export default function Game2048() {
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const [phase, setPhase] = useState<'start' | 'playing' | 'paused' | 'gameover'>('start');
  const [grid, setGrid] = useState<Grid>(() => addRandomTile(addRandomTile(emptyGrid())));
  const [score, setScore] = useState(0);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  const resetGame = useCallback(() => {
    setGrid(addRandomTile(addRandomTile(emptyGrid())));
    setScore(0);
    setPhase('playing');
  }, []);

  const move = useCallback(
    (dir: Dir) => {
      if (phase !== 'playing') return;
      const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      let work = grid.map((r) => [...r]);
      for (let i = 0; i < rotations; i++) work = rotateCW(work);

      let totalGained = 0;
      const slid = work.map((r) => {
        const res = slideRowLeft(r);
        totalGained += res.gained;
        return res.row;
      });

      for (let i = 0; i < (4 - rotations) % 4; i++) {
        work = rotateCW(i === 0 ? slid : work);
      }
      const nextGrid = rotations === 0 ? slid : work;

      const changed = JSON.stringify(nextGrid) !== JSON.stringify(grid);
      if (!changed) return;

      const withTile = addRandomTile(nextGrid);
      if (totalGained > 0) soundFx.gamePoint(soundEnabled);
      setGrid(withTile);
      setScore((s) => s + totalGained);

      if (!hasMoves(withTile)) {
        setPhase('gameover');
      }
    },
    [grid, phase, soundEnabled],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        move('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        move('right');
      } else if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        move('up');
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        move('down');
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, move]);

  return (
    <GameShell
      gameId="2048"
      title="2048 Matrix"
      description="Slide and merge matching powers of two."
      controls="Use Arrow keys / WASD or swipe across the board."
      score={score}
      phase={phase}
      onStart={resetGame}
      onPauseToggle={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
      onRestart={resetGame}
    >
      <div
        className="select-none p-4"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchRef.current.x;
          const dy = t.clientY - touchRef.current.y;
          if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
          else move(dy > 0 ? 'down' : 'up');
        }}
      >
        <div className="grid grid-cols-4 gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/90 p-2.5">
          {grid.flatMap((row, r) =>
            row.map((val, c) => (
              <motion.div
                key={`${r}-${c}-${val}`}
                initial={{ scale: val ? 0.88 : 1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.12 }}
                className={`flex h-14 w-14 items-center justify-center rounded-xl font-mono text-lg font-bold sm:h-16 sm:w-16 ${
                  TILE_COLORS[val] ?? 'bg-rose-500 text-white'
                }`}
              >
                {val > 0 ? val : ''}
              </motion.div>
            )),
          )}
        </div>
      </div>
    </GameShell>
  );
}
