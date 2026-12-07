import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LOCAL_QUESTIONS } from '../../lib/localBank';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { GameShell } from './GameShell';

function buildRevisionSnippets(): string[] {
  const snippets: string[] = [];
  for (const q of LOCAL_QUESTIONS) {
    // Pull short inline code snippets or bold key phrases from loaded answers
    const inlineCodes = q.answerMarkdown.match(/`([^`\n]{10,46})`/g) ?? [];
    for (const raw of inlineCodes) {
      const clean = raw.slice(1, -1).trim();
      if (/^[a-zA-Z0-9_.\-()[\]{}<>,:; =+*/]+$/.test(clean) && !snippets.includes(clean)) {
        snippets.push(clean);
      }
    }
  }
  return snippets.length >= 8
    ? snippets
    : [
        'bcrypt.compare(password, hash)',
        'skip = (page - 1) * limit',
        'findByIdAndUpdate(id, body, { new: true })',
        'Cov(X, X) = Var(X)',
        'priority_queue<pair<int, int>> pq;',
        'SSE = sum((y - y_hat)^2)',
        'df = (rows - 1) * (columns - 1)',
        'jwt.verify(token, process.env.JWT_SECRET)',
      ];
}

export default function TypingSprintGame() {
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const snippets = useMemo(() => buildRevisionSnippets(), []);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [phase, setPhase] = useState<'start' | 'playing' | 'paused' | 'gameover'>('start');
  const [timeLeft, setTimeLeft] = useState(45);
  const [targetIdx, setTargetIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [correctChars, setCorrectChars] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [score, setScore] = useState(0);

  const pickNext = useCallback(
    (excludeIdx: number) => {
      let next = Math.floor(Math.random() * snippets.length);
      if (snippets.length > 1 && next === excludeIdx) {
        next = (next + 1) % snippets.length;
      }
      return next;
    },
    [snippets.length],
  );

  const resetGame = useCallback(() => {
    setTimeLeft(45);
    setTargetIdx(Math.floor(Math.random() * snippets.length));
    setTyped('');
    setCorrectChars(0);
    setTotalChars(0);
    setCompletedCount(0);
    setScore(0);
    setPhase('playing');
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [snippets.length]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPhase('gameover');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const target = snippets[targetIdx] ?? '';
  const elapsedMinutes = Math.max(1 / 60, (45 - timeLeft) / 60);
  const wpm = Math.round(correctChars / 5 / elapsedMinutes);
  const accuracy = totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

  function handleChange(val: string) {
    if (phase !== 'playing') return;
    if (val.length > typed.length) {
      const addedPos = val.length - 1;
      setTotalChars((c) => c + 1);
      if (val[addedPos] === target[addedPos]) {
        setCorrectChars((c) => c + 1);
      }
    }
    setTyped(val);

    if (val === target) {
      soundFx.gamePoint(soundEnabled);
      const nextDone = completedCount + 1;
      setCompletedCount(nextDone);
      setScore(Math.round(wpm * (accuracy / 100)) + nextDone * 15);
      setTyped('');
      setTargetIdx((idx) => pickNext(idx));
    }
  }

  return (
    <GameShell
      gameId="typing"
      title="Code & Term Typing Sprint"
      description="Type real code & exam expressions pulled from your 45 answers."
      controls="Type the highlighted snippet as fast and accurately as you can for 45 seconds."
      score={score}
      phase={phase}
      onStart={resetGame}
      onPauseToggle={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
      onRestart={resetGame}
    >
      <div className="flex w-full max-w-xl flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-300">
          <span>Time: {timeLeft}s</span>
          <span className="text-cyan-300">WPM: {wpm}</span>
          <span className="text-lime-300">Accuracy: {accuracy}%</span>
          <span>Snippets: {completedCount}</span>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900/90 p-4 font-mono text-base tracking-wide sm:text-lg">
          {target.split('').map((ch, idx) => {
            const typedCh = typed[idx];
            const cls =
              typedCh === undefined
                ? idx === typed.length
                  ? 'border-b-2 border-cyan-400 text-slate-300'
                  : 'text-slate-500'
                : typedCh === ch
                  ? 'text-lime-400'
                  : 'bg-rose-500/30 text-rose-300';
            return (
              <span key={idx} className={cls}>
                {ch}
              </span>
            );
          })}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleChange(e.target.value)}
          disabled={phase !== 'playing'}
          placeholder="Start typing the snippet above..."
          className="w-full rounded-xl border border-violet-500/40 bg-slate-900 px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-cyan-400"
          aria-label="Typing sprint input"
        />
      </div>
    </GameShell>
  );
}
