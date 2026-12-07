import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Bookmark, CheckCircle2, Clock, Code2, FileText, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Skeleton } from '../components/common/Skeleton';
import { useStudyStore } from '../store/useStudyStore';

export default function LibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const subjects = useStudyStore((s) => s.subjects);
  const questions = useStudyStore((s) => s.questions);
  const completedIds = useStudyStore((s) => s.progress.completedIds);
  const bookmarks = useStudyStore((s) => s.progress.bookmarks);
  const loading = useStudyStore((s) => s.loadingQuestions);

  const selectedSubject = searchParams.get('subject') ?? 'all';
  const [typeFilter, setTypeFilter] = useState<'all' | 'descriptive' | 'coding'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending' | 'bookmarked'>(
    'all',
  );
  const [search, setSearch] = useState('');

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (selectedSubject !== 'all' && item.subject !== selectedSubject) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (statusFilter === 'completed' && !completedSet.has(item.id)) return false;
      if (statusFilter === 'pending' && completedSet.has(item.id)) return false;
      if (statusFilter === 'bookmarked' && !bookmarkSet.has(item.id)) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.question.toLowerCase().includes(q) &&
        !item.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [questions, selectedSubject, typeFilter, statusFilter, search, completedSet, bookmarkSet]);

  const grouped = useMemo(() => {
    const groups = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const list = groups.get(item.subject) ?? [];
      list.push(item);
      groups.set(item.subject, list);
    }
    return Array.from(groups.entries());
  }, [filtered]);

  function setSubject(subj: string) {
    if (subj === 'all') {
      searchParams.delete('subject');
    } else {
      searchParams.set('subject', subj);
    }
    setSearchParams(searchParams, { replace: true });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Question Library</h1>
          <p className="text-sm text-slate-400">
            Showing {filtered.length} of {questions.length} exam questions (15 marks each)
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, keyword, or ID..."
            aria-label="Search questions"
            className="w-full rounded-xl border border-slate-500/30 bg-white/70 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 dark:bg-slate-900/75"
          />
        </div>
      </div>

      {/* Filter chips */}
      <div className="sq-panel space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSubject('all')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              selectedSubject === 'all'
                ? 'bg-violet-600 text-white'
                : 'border border-slate-500/30 text-slate-400 hover:border-cyan-400'
            }`}
          >
            All Subjects
          </button>
          {subjects.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => setSubject(s.name)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                selectedSubject === s.name
                  ? 'bg-violet-600 text-white'
                  : 'border border-slate-500/30 text-slate-400 hover:border-cyan-400'
              }`}
            >
              {s.name} ({s.completedCount}/{s.count})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-500/20 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'descriptive', 'coding'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize ${
                  typeFilter === t
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'bg-slate-500/15 text-slate-400 hover:text-white'
                }`}
              >
                {t === 'all' ? 'All types' : t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'completed', 'bookmarked'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize ${
                  statusFilter === st
                    ? 'bg-lime-400 text-slate-950 font-semibold'
                    : 'bg-slate-500/15 text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      {loading && questions.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <div className="sq-panel flex flex-col items-center justify-center gap-3 py-14 text-center">
          <p className="font-display text-lg font-semibold">No questions match those filters</p>
          <button
            type="button"
            onClick={() => {
              setSubject('all');
              setTypeFilter('all');
              setStatusFilter('all');
              setSearch('');
            }}
            className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map(([subjectName, list]) => (
            <section key={subjectName} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-500/20 pb-2">
                <h2 className="font-display text-lg font-bold text-cyan-500 dark:text-cyan-300">
                  {subjectName}
                </h2>
                <span className="font-mono text-xs text-slate-400">{list.length} questions</span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {list.map((q) => {
                  const done = completedSet.has(q.id);
                  const bookmarked = bookmarkSet.has(q.id);
                  return (
                    <Link
                      key={q.id}
                      to={`/q/${q.id}`}
                      className={`sq-panel sq-focus-ring group flex flex-col justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:border-cyan-400/60 ${
                        done ? 'border-lime-400/35' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-violet-400">
                            {q.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              q.type === 'coding'
                                ? 'bg-cyan-500/15 text-cyan-400'
                                : 'bg-violet-500/15 text-violet-300'
                            }`}
                          >
                            {q.type === 'coding' ? (
                              <Code2 className="h-3 w-3" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                            {q.type}
                          </span>
                          <span className="rounded-md bg-lime-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-lime-400">
                            {q.marks}m
                          </span>
                          {q.needsSyllabusCheck && (
                            <span
                              className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-400"
                              title="Contains syllabus-specific item"
                            >
                              <AlertTriangle className="h-3 w-3" /> Check
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {bookmarked && (
                            <Bookmark className="h-4 w-4 fill-amber-400 text-amber-400" />
                          )}
                          {done && <CheckCircle2 className="h-4 w-4 text-lime-400" />}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-display text-base font-bold group-hover:text-cyan-400">
                          {q.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                          {q.question}
                        </p>
                      </div>

                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {q.suggestedMinutes} min
                        </span>
                        <span className="text-cyan-400 opacity-0 transition group-hover:opacity-100">
                          Study →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </motion.div>
  );
}
