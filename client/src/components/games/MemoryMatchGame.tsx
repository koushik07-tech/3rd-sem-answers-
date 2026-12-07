import { useCallback, useEffect, useState } from 'react';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { GameShell } from './GameShell';

const EMOJIS = ['🧠', '💻', '🗄️', '📊', '🔐', '⚡', '🌲', '🚀'];

interface CardItem {
  uid: number;
  emoji: string;
  matched: boolean;
}

function createDeck(): CardItem[] {
  const doubled = [...EMOJIS, ...EMOJIS].map((emoji, uid) => ({
    uid,
    emoji,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export default function MemoryMatchGame() {
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const [phase, setPhase] = useState<'start' | 'playing' | 'paused' | 'gameover'>('start');
  const [cards, setCards] = useState<CardItem[]>(() => createDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [score, setScore] = useState(0);

  const resetGame = useCallback(() => {
    setCards(createDeck());
    setFlipped([]);
    setMoves(0);
    setElapsed(0);
    setScore(0);
    setPhase('playing');
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  function handleFlip(idx: number) {
    if (phase !== 'playing') return;
    if (flipped.length >= 2) return;
    if (flipped.includes(idx) || cards[idx].matched) return;

    soundFx.click(soundEnabled);
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextFlipped;
      if (cards[a].emoji === cards[b].emoji) {
        soundFx.gamePoint(soundEnabled);
        const updated = cards.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c,
        );
        setCards(updated);
        setFlipped([]);

        const matchedPairs = updated.filter((c) => c.matched).length / 2;
        const currentScore = matchedPairs * 25;
        setScore(currentScore);

        if (matchedPairs === EMOJIS.length) {
          const finalScore = Math.max(50, 320 - nextMoves * 8 - elapsed);
          setScore(finalScore);
          setPhase('gameover');
        }
      } else {
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  }

  return (
    <GameShell
      gameId="memory"
      title="Memory Match"
      description="Pair all 8 study & CS glyphs in minimal moves."
      controls="Tap or click any two cards to reveal and match pairs."
      score={score}
      phase={phase}
      onStart={resetGame}
      onPauseToggle={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
      onRestart={resetGame}
    >
      <div className="flex flex-col items-center gap-3 p-4">
        <div className="flex gap-4 font-mono text-xs text-slate-300">
          <span>Moves: {moves}</span>
          <span>Time: {elapsed}s</span>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {cards.map((card, idx) => {
            const isOpen = card.matched || flipped.includes(idx);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(idx)}
                className={`flex h-14 w-14 items-center justify-center rounded-xl border text-2xl transition sm:h-16 sm:w-16 ${
                  card.matched
                    ? 'border-lime-400/60 bg-lime-500/15'
                    : isOpen
                      ? 'border-cyan-400 bg-violet-600/30'
                      : 'border-slate-700 bg-slate-800/80 hover:border-violet-400'
                }`}
                aria-label={isOpen ? card.emoji : 'Hidden card'}
              >
                {isOpen ? card.emoji : '?'}
              </button>
            );
          })}
        </div>
      </div>
    </GameShell>
  );
}
