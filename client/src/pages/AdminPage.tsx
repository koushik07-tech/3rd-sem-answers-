import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpDown, Download, Search, ShieldCheck, Users } from 'lucide-react';
import { Skeleton } from '../components/common/Skeleton';
import { api, isBackendAvailable } from '../lib/api';
import { getLocalAdminUsers } from '../lib/localBank';
import type { AdminUserRow } from '../types';

type SortKey = 'name' | 'createdAt' | 'lastLoginAt' | 'questionsCompleted' | 'xp';
const PAGE_SIZE = 10;

function formatDate(iso: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function escapeCsvCell(val: string | number | null): string {
  const s = val === null ? '' : String(val);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export default function AdminPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      const online = await isBackendAvailable();
      if (!online) {
        if (mounted) {
          setUsers(getLocalAdminUsers());
          setLoading(false);
        }
        return;
      }
      try {
        const res = await api.getAdminUsers();
        if (mounted) {
          setUsers(res.users);
          setLoading(false);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to fetch users');
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.college.toLowerCase().includes(q) ||
            u.semester.toLowerCase().includes(q),
        )
      : [...users];

    filtered.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'questionsCompleted' || sortKey === 'xp') {
        return (a[sortKey] - b[sortKey]) * mul;
      }
      const av = (a[sortKey] ?? '') as string;
      const bv = (b[sortKey] ?? '') as string;
      return av.localeCompare(bv) * mul;
    });

    return filtered;
  }, [users, search, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredAndSorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(1);
  }

  function exportCsv() {
    const headers = [
      'Name',
      'Email',
      'Role',
      'College',
      'Semester',
      'Registered',
      'Last Login',
      'Questions Completed',
      'XP',
    ];
    const lines = [
      headers.join(','),
      ...filteredAndSorted.map((u) =>
        [
          u.name,
          u.email,
          u.role,
          u.college,
          u.semester,
          u.createdAt,
          u.lastLoginAt ?? '',
          u.questionsCompleted,
          u.xp,
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'studyquest-registered-users.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-cyan-400" />
          <div>
            <h1 className="font-display text-2xl font-bold">Registered Users (Admin)</h1>
            <p className="text-xs text-slate-400">
              Monitor student registrations, activity, and progress across the platform.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={filteredAndSorted.length === 0}
          className="flex items-center gap-1.5 rounded-xl bg-lime-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-lime-300 disabled:opacity-50"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sq-panel p-4">
          <p className="text-xs text-slate-400">Total Accounts</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl font-bold text-cyan-400">
            <Users className="h-5 w-5" /> {users.length}
          </p>
        </div>
        <div className="sq-panel p-4">
          <p className="text-xs text-slate-400">Total Questions Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-lime-400">
            {users.reduce((sum, u) => sum + u.questionsCompleted, 0)}
          </p>
        </div>
        <div className="sq-panel p-4">
          <p className="text-xs text-slate-400">Combined XP Earned</p>
          <p className="mt-1 font-mono text-2xl font-bold text-violet-400">
            {users.reduce((sum, u) => sum + u.xp, 0)}
          </p>
        </div>
      </div>

      <div className="sq-panel space-y-4 p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, college, semester..."
            aria-label="Search registered users"
            className="w-full rounded-xl border border-slate-500/30 bg-white/70 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 dark:bg-slate-900/75"
          />
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : error ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-500/25 text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 font-semibold hover:text-cyan-300"
                      >
                        Name <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3">Email</th>
                    <th className="py-2.5 pr-3">College</th>
                    <th className="py-2.5 pr-3">Semester</th>
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('createdAt')}
                        className="inline-flex items-center gap-1 font-semibold hover:text-cyan-300"
                      >
                        Registered <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('lastLoginAt')}
                        className="inline-flex items-center gap-1 font-semibold hover:text-cyan-300"
                      >
                        Last Login <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('questionsCompleted')}
                        className="inline-flex items-center gap-1 font-semibold hover:text-cyan-300"
                      >
                        Completed <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('xp')}
                        className="inline-flex items-center gap-1 font-semibold hover:text-cyan-300"
                      >
                        XP <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                        No users match your search.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((u) => (
                      <tr key={u.id} className="border-t border-slate-500/15">
                        <td className="py-2.5 pr-3 font-medium">
                          {u.name}{' '}
                          {u.role === 'admin' && (
                            <span className="ml-1 rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] text-violet-300">
                              ADMIN
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-xs text-cyan-400">{u.email}</td>
                        <td className="py-2.5 pr-3 text-xs text-slate-400">
                          {u.college || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-400">
                          {u.semester || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-400">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-slate-400">
                          {formatDate(u.lastLoginAt)}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono font-semibold text-lime-400">
                          {u.questionsCompleted} / 45
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold text-violet-400">
                          {u.xp}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-500/20 pt-3 text-xs">
                <span className="text-slate-400">
                  Page {currentPage} of {totalPages} ({filteredAndSorted.length} users)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-500/30 px-3 py-1 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-500/30 px-3 py-1 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}
