import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, Clock, GraduationCap, Play, RotateCcw } from 'lucide-react';
import { MarkdownRenderer } from '../components/study/MarkdownRenderer';
import { soundFx } from '../lib/sound';
import { useStudyStore } from '../store/useStudyStore';
import type { QuestionDetail } from '../types';

function formatMmSs(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ExamPage() {
  const subjects = useStudyStore((s) => s.subjects);
  const questions = useStudyStore((s) => s.questions);
  const fetchQuestionDetail = useStudyStore((s) => s.fetchQuestionDetail);
  const soundEnabled = useStudyStore((s) => s.settings.soundEnabled);
  const fontSize = useStudyStore((s) => s.settings.fontSize);

  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [phase, setPhase] = useState<'setup' | 'running' | 'grading'>('setup');
  const [examQuestions, setExamQuestions] = useState<QuestionDetail[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [scores, setScores] = useState<Record<string, number>>({});
  const [examEndsAtMs, setExamEndsAtMs] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [loadingExam, setLoadingExam] = useState(false);

  async function startExam() {
    setLoadingExam(true);
    const pool =
      selectedSubject === 'all'
        ? [...questions]
        : questions.filter((q) => q.subject === selectedSubject);

    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const picked = pool.slice(0, 5);
    const full = (await Promise.all(picked.map((p) => fetchQuestionDetail(p.id)))).filter(
      (q): q is QuestionDetail => q !== null,
    );

    const totalMinutes = full.reduce((sum, q) => sum + q.suggestedMinutes, 0);
    setExamQuestions(full);
    setActiveIdx(0);
    setDrafts({});
    setScores(Object.fromEntries(full.map((q) => [q.id, 12])));
    const endsAt = Date.now() + totalMinutes * 60 * 1000;
    setExamEndsAtMs(endsAt);
    setRemainingSec(totalMinutes * 60);
    setLoadingExam(false);
    setPhase('running');
  }

  useEffect(() => {
    if (phase !== 'running') return;
    const update = () => {
      const rem = Math.max(0, Math.ceil((examEndsAtMs - Date.now()) / 1000));
      setRemainingSec(rem);
      if (rem === 0) {
        soundFx.timerEnd(soundEnabled);
        setPhase('grading');
      }
    };
    update();
    const id = window.setInterval(update, 500);
    return () => window.clearInterval(id);
  }, [phase, examEndsAtMs, soundEnabled]);

  const maxPossible = examQuestions.length * 15;
  const totalScore = useMemo(
    () => examQuestions.reduce((sum, q) => sum + (scores[q.id] ?? 0), 0),
    [examQuestions, scores],
  );
  const pct = maxPossible > 0 ? Math.round((totalScore / maxPossible) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="h-6 w-6 text-violet-400" />
          <div>
            <h1 className="font-display text-2xl font-bold">Mock Exam Mode</h1>
            <p className="text-xs text-slate-400">
              5 random 15-mark questions, one overall timer, answers hidden until Submit.
            </p>
          </div>
        </div>

        {phase === 'running' && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/10 px-3 py-1.5 font-mono text-sm font-bold text-cyan-300">
              <Clock className="h-4 w-4" /> {formatMmSs(remainingSec)}
            </div>
            <button
              type="button"
              onClick={() => {
                soundFx.success(soundEnabled);
                setPhase('grading');
              }}
              className="rounded-xl bg-lime-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-lime-300"
            >
              Submit Exam
            </button>
          </div>
        )}
      </div>

      {phase === 'setup' && (
        <div className="sq-panel mx-auto max-w-xl space-y-5 p-6">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Choose Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-500/30 bg-slate-100/80 px-3.5 py-2.5 text-sm dark:bg-slate-900/80"
            >
              <option value="all">All Subjects Mixed (5 random questions)</option>
              {subjects.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} ({s.count} questions)
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={loadingExam || questions.length === 0}
            onClick={() => void startExam()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-glow disabled:opacity-50"
          >
            <Play className="h-4 w-4" /> {loadingExam ? 'Preparing 5 questions...' : 'Start 75-Mark Exam'}
          </button>
        </div>
      )}

      {phase === 'running' && examQuestions[activeIdx] && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {examQuestions.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`rounded-xl px-3 py-1.5 font-mono text-xs font-semibold ${
                  idx === activeIdx
                    ? 'bg-violet-600 text-white'
                    : drafts[q.id]?.trim()
                      ? 'border border-lime-400/50 bg-lime-500/15 text-lime-300'
                      : 'border border-slate-500/30 text-slate-400'
                }`}
              >
                Q{idx + 1} · {q.id}
              </button>
            ))}
          </div>

          <div className="sq-panel space-y-4 p-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono font-bold text-cyan-400">
                Question {activeIdx + 1} of {examQuestions.length} ({examQuestions[activeIdx].id})
              </span>
              <span>15 marks · ~{examQuestions[activeIdx].suggestedMinutes} min</span>
            </div>

            <h2 className="font-display text-xl font-bold">{examQuestions[activeIdx].title}</h2>
            <p className="text-[15px] leading-7 text-slate-700 dark:text-slate-200">
              {examQuestions[activeIdx].question}
            </p>

            <textarea
              rows={8}
              value={drafts[examQuestions[activeIdx].id] ?? ''}
              onChange={(e) =>
                setDrafts((d) => ({ ...d, [examQuestions[activeIdx].id]: e.target.value }))
              }
              placeholder="Outline your answer or C++/Node solution here before submitting..."
              className="w-full rounded-xl border border-slate-500/30 bg-slate-100/70 p-3 font-mono text-sm outline-none focus:border-cyan-400 dark:bg-slate-900/75"
            />
          </div>
        </div>
      )}

      {phase === 'grading' && (
        <div className="space-y-5">
          {/* Summary Banner */}
          <div className="sq-panel flex flex-wrap items-center justify-between gap-4 border-lime-400/40 p-5">
            <div className="flex items-center gap-3">
              <Award className="h-8 w-8 text-lime-400" />
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Self-Graded Score</p>
                <p className="font-display text-2xl font-bold text-lime-400">
                  {totalScore} / {maxPossible} ({pct}%)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" /> New Mock Exam
            </button>
          </div>

          {examQuestions.map((q, idx) => (
            <div key={q.id} className="sq-panel space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-500/20 pb-3">
                <div>
                  <span className="font-mono text-xs text-cyan-400">
                    Q{idx + 1} · {q.id}
                  </span>
                  <h3 className="font-display text-lg font-bold">{q.title}</h3>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-3 py-1.5">
                  <CheckCircle2 className="h-4 w-4 text-lime-400" />
                  <label htmlFor={`grade-${q.id}`} className="text-xs font-semibold">
                    Self-grade (0–15):
                  </label>
                  <input
                    id={`grade-${q.id}`}
                    type="number"
                    min={0}
                    max={15}
                    value={scores[q.id] ?? 0}
                    onChange={(e) =>
                      setScores((s) => ({
                        ...s,
                        [q.id]: Math.max(0, Math.min(15, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-16 rounded-lg border border-slate-600 bg-slate-900 px-2 py-1 text-center font-mono text-sm font-bold text-lime-300"
                  />
                </div>
              </div>

              {drafts[q.id]?.trim() && (
                <div className="rounded-xl border border-slate-500/25 bg-slate-900/40 p-3">
                  <p className="mb-1 text-xs font-semibold text-slate-400">Your Outline</p>
                  <p className="whitespace-pre-wrap font-mono text-xs text-slate-200">
                    {drafts[q.id]}
                  </p>
                </div>
              )}

              <MarkdownRenderer
                content={q.answerMarkdown}
                defaultCodeLanguage={q.language}
                highlightSyllabusWarning={q.needsSyllabusCheck}
                fontSize={fontSize}
              />
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
