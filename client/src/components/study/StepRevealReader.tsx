import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, Layers, RotateCcw } from 'lucide-react';
import { splitMarkdownIntoSteps } from '../../lib/markdownSteps';
import { soundFx } from '../../lib/sound';
import { useStudyStore } from '../../store/useStudyStore';
import { MarkdownRenderer } from './MarkdownRenderer';

interface StepRevealReaderProps {
  questionId: string;
  answerMarkdown: string;
  defaultCodeLanguage?: string | null;
  needsSyllabusCheck?: boolean;
}

export function StepRevealReader({
  questionId,
  answerMarkdown,
  defaultCodeLanguage,
  needsSyllabusCheck,
}: StepRevealReaderProps) {
  const fontSize = useStudyStore((s) => s.settings.fontSize);
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);

  const steps = useMemo(() => splitMarkdownIntoSteps(answerMarkdown), [answerMarkdown]);
  const [revealedCount, setRevealedCount] = useState(1);
  const [showFull, setShowFull] = useState(false);

  // Reset to Step 1 whenever question changes
  useEffect(() => {
    setRevealedCount(1);
    setShowFull(false);
  }, [questionId]);

  const allRevealed = showFull || revealedCount >= steps.length;

  function revealNext() {
    if (allRevealed) return;
    soundFx.click(soundEnabled);
    setRevealedCount((c) => Math.min(steps.length, c + 1));
  }

  // Keyboard shortcut: Right Arrow reveals next chunk when not typing in an input
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        revealNext();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const visibleSteps = showFull ? steps : steps.slice(0, revealedCount);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-500/20 bg-slate-200/40 px-3.5 py-2.5 dark:bg-slate-900/55">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Layers className="h-4 w-4 text-violet-400" />
          <span>
            {showFull
              ? `Full answer (${steps.length} sections)`
              : `Step ${revealedCount} of ${steps.length}`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!showFull && revealedCount > 1 && (
            <button
              type="button"
              onClick={() => setRevealedCount(1)}
              className="flex items-center gap-1 rounded-lg border border-slate-500/30 px-2.5 py-1 text-xs font-medium hover:border-cyan-400/50"
            >
              <RotateCcw className="h-3 w-3" /> Restart
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFull((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-600 transition hover:bg-violet-500/25 dark:text-violet-300"
          >
            <Eye className="h-3.5 w-3.5" />
            {showFull ? 'Reveal in steps' : 'Show full answer'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {visibleSteps.map((chunk, idx) => (
          <motion.div
            key={`${questionId}-step-${idx}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="rounded-2xl border border-slate-500/15 bg-white/40 p-4 dark:bg-slate-900/40"
          >
            <MarkdownRenderer
              content={chunk}
              defaultCodeLanguage={defaultCodeLanguage}
              highlightSyllabusWarning={needsSyllabusCheck}
              fontSize={fontSize}
            />
          </motion.div>
        ))}
      </div>

      {!allRevealed && (
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-400">
            Press <kbd className="rounded border border-slate-600 px-1.5 py-0.5 font-mono text-[11px]">→</kbd> to reveal next step
          </span>
          <button
            type="button"
            onClick={revealNext}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:brightness-110"
          >
            <span>Next step</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
