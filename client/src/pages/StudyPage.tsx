import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileText,
  Save,
  StickyNote,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Skeleton } from '../components/common/Skeleton';
import { MarkdownRenderer } from '../components/study/MarkdownRenderer';
import { QuestionTimer } from '../components/study/QuestionTimer';
import { SampleCasePanel } from '../components/study/SampleCasePanel';
import { StepRevealReader } from '../components/study/StepRevealReader';
import { soundFx } from '../lib/sound';
import { getTimerElapsedMs, useStudyStore } from '../store/useStudyStore';
import { useUiStore } from '../store/useUiStore';
import type { QuestionDetail } from '../types';

function extractCodeBlocksMarkdown(markdown: string): string {
  const matches = markdown.match(/```[\s\S]*?```/g);
  return matches ? matches.join('\n\n') : '';
}

export default function StudyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const questions = useStudyStore((s) => s.questions);
  const progress = useStudyStore((s) => s.progress);
  const settings = useStudyStore((s) => s.settings);
  const fetchQuestionDetail = useStudyStore((s) => s.fetchQuestionDetail);
  const setLastVisitedQuestion = useStudyStore((s) => s.setLastVisitedQuestion);
  const markComplete = useStudyStore((s) => s.markComplete);
  const toggleBookmark = useStudyStore((s) => s.toggleBookmark);
  const saveNotes = useStudyStore((s) => s.saveNotes);
  const startQuestionTimer = useStudyStore((s) => s.startQuestionTimer);
  const pauseQuestionTimer = useStudyStore((s) => s.pauseQuestionTimer);
  const pushToast = useUiStore((s) => s.pushToast);

  const [detail, setDetail] = useState<QuestionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'answer' | 'code' | 'notes'>('answer');
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    setLoading(true);
    setTab('answer');
    setLastVisitedQuestion(id);

    fetchQuestionDetail(id).then((q) => {
      if (!mounted) return;
      setDetail(q);
      setNotesDraft(useStudyStore.getState().progress.notesByQuestion[id] ?? '');
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [id, fetchQuestionDetail, setLastVisitedQuestion]);

  const { prevId, nextId } = useMemo(() => {
    const idx = questions.findIndex((q) => q.id === id);
    return {
      prevId: idx > 0 ? questions[idx - 1].id : null,
      nextId: idx >= 0 && idx + 1 < questions.length ? questions[idx + 1].id : null,
    };
  }, [questions, id]);

  const isCompleted = id ? progress.completedIds.includes(id) : false;
  const isBookmarked = id ? progress.bookmarks.includes(id) : false;

  const handleMarkDone = useCallback(
    async (explicitSeconds?: number) => {
      if (!detail) return;
      const timer = useStudyStore.getState().questionTimers[detail.id];
      const elapsed =
        explicitSeconds ?? (timer ? Math.floor(getTimerElapsedMs(timer, Date.now()) / 1000) : 0);

      const res = await markComplete(detail.id, elapsed);
      soundFx.success(settings.soundEnabled);
      pushToast({
        title: res.xpEarned > 0 ? `Completed! +${res.xpEarned + res.bonusEarned} XP` : 'Marked complete',
        description:
          res.bonusEarned > 0
            ? `Includes +${res.bonusEarned} XP speed bonus for finishing within ${detail.suggestedMinutes}m!`
            : undefined,
        variant: 'success',
      });
    },
    [detail, markComplete, pushToast, settings.soundEnabled],
  );

  const handleToggleBookmark = useCallback(async () => {
    if (!detail) return;
    const on = await toggleBookmark(detail.id);
    soundFx.click(settings.soundEnabled);
    pushToast({
      title: on ? 'Bookmarked question' : 'Bookmark removed',
      variant: 'info',
    });
  }, [detail, toggleBookmark, pushToast, settings.soundEnabled]);

  // Keyboard shortcuts: J next, K prev, Space timer toggle, B bookmark
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (!detail) return;

      if (e.key === 'j' || e.key === 'J') {
        if (nextId) navigate(`/q/${nextId}`);
      } else if (e.key === 'k' || e.key === 'K') {
        if (prevId) navigate(`/q/${prevId}`);
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        void handleToggleBookmark();
      } else if (e.key === ' ') {
        e.preventDefault();
        const timer = useStudyStore.getState().questionTimers[detail.id];
        if (timer?.status === 'running') pauseQuestionTimer(detail.id);
        else startQuestionTimer(detail.id, detail.suggestedMinutes);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detail, nextId, prevId, navigate, handleToggleBookmark, pauseQuestionTimer, startQuestionTimer]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 lg:col-span-5" />
          <Skeleton className="h-96 lg:col-span-7" />
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="sq-panel flex flex-col items-center justify-center gap-3 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Question not found</h1>
        <p className="text-sm text-slate-400">No question exists with ID &ldquo;{id}&rdquo;.</p>
        <Link to="/library" className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white">
          Back to Library
        </Link>
      </div>
    );
  }

  const codeOnlyMarkdown =
    detail.type === 'coding' ? extractCodeBlocksMarkdown(detail.answerMarkdown) : '';

  return (
    <motion.div
      key={detail.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Top action & timer bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            to="/library"
            className="rounded-xl border border-slate-500/30 px-3 py-1.5 text-xs font-semibold hover:border-cyan-400"
          >
            ← Library
          </Link>
          <span className="font-mono text-xs font-bold text-violet-400">{detail.id}</span>
          <span className="text-xs text-slate-400">{detail.subject}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => prevId && navigate(`/q/${prevId}`)}
            disabled={!prevId}
            className="sq-focus-ring flex items-center gap-1 rounded-xl border border-slate-500/30 px-2.5 py-1.5 text-xs font-medium disabled:opacity-40"
            title="Previous question (K)"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <button
            type="button"
            onClick={() => nextId && navigate(`/q/${nextId}`)}
            disabled={!nextId}
            className="sq-focus-ring flex items-center gap-1 rounded-xl border border-slate-500/30 px-2.5 py-1.5 text-xs font-medium disabled:opacity-40"
            title="Next question (J)"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <QuestionTimer
        questionId={detail.id}
        suggestedMinutes={detail.suggestedMinutes}
        onMarkComplete={(secs) => void handleMarkDone(secs)}
      />

      {detail.needsSyllabusCheck && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-400/50 bg-amber-500/15 p-3.5 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <p>
            This answer has a syllabus-specific item. Verify the highlighted{' '}
            <span className="font-bold">⚠️</span> line against your class notes.
          </p>
        </div>
      )}

      {/* Split Question & Answer layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Question prompt & controls */}
        <div className="space-y-4 lg:col-span-5">
          <div className="sq-panel space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-md bg-violet-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-violet-400">
                  {detail.type}
                </span>
                <span className="rounded-md bg-lime-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-lime-400">
                  {detail.marks} marks
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleToggleBookmark()}
                aria-label="Toggle bookmark"
                className={`rounded-lg border p-1.5 transition ${
                  isBookmarked
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-400'
                    : 'border-slate-500/30 text-slate-400 hover:text-amber-300'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-amber-400' : ''}`} />
              </button>
            </div>

            <h1 className="font-display text-xl font-bold leading-snug">{detail.title}</h1>
            <p className="whitespace-pre-wrap text-[15px] leading-7 text-slate-700 dark:text-slate-200">
              {detail.question}
            </p>

            <div className="flex flex-wrap gap-2 border-t border-slate-500/20 pt-4">
              <button
                type="button"
                onClick={() => void handleMarkDone()}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  isCompleted
                    ? 'border border-lime-400/50 bg-lime-500/15 text-lime-400'
                    : 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-glow hover:brightness-110'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isCompleted ? 'Completed (+15 XP earned)' : 'Mark Complete (+15 XP)'}
              </button>
            </div>
          </div>

          {/* Shortcuts legend */}
          <div className="sq-panel hidden flex-wrap gap-3 p-3.5 text-[11px] text-slate-400 sm:flex">
            <span>
              <kbd className="rounded border border-slate-600 px-1.5 py-0.5 font-mono">Space</kbd> Start/Pause
            </span>
            <span>
              <kbd className="rounded border border-slate-600 px-1.5 py-0.5 font-mono">→</kbd> Next step
            </span>
            <span>
              <kbd className="rounded border border-slate-600 px-1.5 py-0.5 font-mono">J</kbd>/
              <kbd className="rounded border border-slate-600 px-1.5 py-0.5 font-mono">K</kbd> Next/Prev Q
            </span>
            <span>
              <kbd className="rounded border border-slate-600 px-1.5 py-0.5 font-mono">B</kbd> Bookmark
            </span>
          </div>
        </div>

        {/* Right: Tabs Answer | Code | Notes */}
        <div className="space-y-4 lg:col-span-7">
          <div className="sq-panel p-5">
            <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-500/20 pb-3" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'answer'}
                onClick={() => setTab('answer')}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === 'answer'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:bg-slate-500/15'
                }`}
              >
                <FileText className="h-3.5 w-3.5" /> Answer
              </button>

              {detail.type === 'coding' && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'code'}
                  onClick={() => setTab('code')}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    tab === 'code'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-400 hover:bg-slate-500/15'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" /> Code &amp; Samples
                </button>
              )}

              <button
                type="button"
                role="tab"
                aria-selected={tab === 'notes'}
                onClick={() => setTab('notes')}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === 'notes'
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-400 hover:bg-slate-500/15'
                }`}
              >
                <StickyNote className="h-3.5 w-3.5" /> Notes
              </button>
            </div>

            {tab === 'answer' && (
              <div>
                <StepRevealReader
                  questionId={detail.id}
                  answerMarkdown={detail.answerMarkdown}
                  defaultCodeLanguage={detail.language}
                  needsSyllabusCheck={detail.needsSyllabusCheck}
                />
                {detail.type === 'coding' && (
                  <SampleCasePanel
                    questionText={detail.question}
                    answerMarkdown={detail.answerMarkdown}
                  />
                )}
              </div>
            )}

            {tab === 'code' && detail.type === 'coding' && (
              <div className="space-y-4">
                {codeOnlyMarkdown ? (
                  <MarkdownRenderer
                    content={codeOnlyMarkdown}
                    defaultCodeLanguage={detail.language}
                    fontSize={settings.fontSize}
                  />
                ) : (
                  <p className="text-sm text-slate-400">No fenced code blocks in this answer.</p>
                )}
                <SampleCasePanel
                  questionText={detail.question}
                  answerMarkdown={detail.answerMarkdown}
                />
              </div>
            )}

            {tab === 'notes' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Personal exam notes for <span className="font-mono text-cyan-400">{detail.id}</span> (saved to backend &amp; offline storage).
                </p>
                <textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={10}
                  placeholder="Write mnemonics, formula reminders, or syllabus-specific notes here..."
                  className="w-full rounded-xl border border-slate-500/30 bg-slate-100/70 p-3 text-sm outline-none focus:border-cyan-400 dark:bg-slate-900/70"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingNotes}
                    onClick={async () => {
                      setSavingNotes(true);
                      await saveNotes(detail.id, notesDraft);
                      setSavingNotes(false);
                      pushToast({ title: 'Notes saved', variant: 'success' });
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" /> {savingNotes ? 'Saving...' : 'Save Notes'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
