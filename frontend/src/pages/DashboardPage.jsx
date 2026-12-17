import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Calendar,
  GitCompareArrows,
  LayoutDashboard,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { clearHistory, deleteHistoryItem, fetchHistory } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function formatShortDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

function formatFullDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function DashboardPage({ onStatsChanged }) {
  const { token, handleExpiredSession } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [compareIds, setCompareIds] = useState([]);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchHistory({ token, onUnauthorized: handleExpiredSession });
      setItems(data.items || []);
    } catch (err) {
      setError(err.message || 'Could not load your history.');
    } finally {
      setLoading(false);
    }
  }, [token, handleExpiredSession]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const chartData = useMemo(() => {
    return [...items].reverse().map((item, idx) => ({
      name: item.job_label
        ? `${item.job_label} (${formatShortDate(item.created_at)})`
        : `#${idx + 1}`,
      shortDate: formatShortDate(item.created_at),
      score: item.final_score,
      coverage: item.keyword_coverage,
    }));
  }, [items]);

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedPair = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const first = items.find((i) => i.id === compareIds[0]);
    const second = items.find((i) => i.id === compareIds[1]);
    if (!first || !second) return null;
    return [first, second];
  }, [compareIds, items]);

  const handleDeleteOne = async (id) => {
    setBusyId(id);
    try {
      await deleteHistoryItem({ id, token, onUnauthorized: handleExpiredSession });
      setItems((prev) => prev.filter((i) => i.id !== id));
      setCompareIds((prev) => prev.filter((x) => x !== id));
      showToast('Analysis deleted from history.', 'success');
      onStatsChanged?.();
    } catch (err) {
      setError(err.message || 'Could not delete entry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearAll = async () => {
    setClearingAll(true);
    try {
      await clearHistory({ token, onUnauthorized: handleExpiredSession });
      setItems([]);
      setCompareIds([]);
      setConfirmClearAll(false);
      showToast('All saved analyses cleared.', 'success');
      onStatsChanged?.();
    } catch (err) {
      setError(err.message || 'Could not clear history.');
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <section aria-label="Dashboard" className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display flex items-center gap-2.5 text-3xl font-bold text-slate-900 dark:text-white">
              <LayoutDashboard className="h-7 w-7 text-accent-500" aria-hidden="true" />
              <span>Dashboard</span>
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Track your saved match scores and compare resume iterations side by side.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/analyzer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-500 dark:bg-accent-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New analysis</span>
            </Link>

            {items.length > 0 && !loading && (
              <>
                {confirmClearAll ? (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-2">
                    <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                      Clear all {items.length} entries?
                    </span>
                    <button
                      type="button"
                      disabled={clearingAll}
                      onClick={handleClearAll}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                    >
                      {clearingAll ? 'Clearing...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      disabled={clearingAll}
                      onClick={() => setConfirmClearAll(false)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear all</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Privacy reminder */}
        <div className="flex items-start gap-2.5 rounded-xl border border-accent-500/25 bg-accent-500/10 px-4 py-3 text-xs text-slate-700 dark:text-slate-200">
          <Lock
            className="mt-0.5 h-4 w-4 shrink-0 text-accent-600 dark:text-accent-400"
            aria-hidden="true"
          />
          <span>
            Resume and job description text are processed in memory and never stored. If you create
            an account, we store only your email, a hashed password, and your score history.
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-700 sm:flex-row sm:items-center dark:text-rose-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadHistory}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-500/40 bg-white/80 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:bg-slate-900 dark:text-rose-300"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4" aria-label="Loading dashboard">
            <div className="h-56 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
            <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
          </div>
        ) : items.length === 0 ? (
          <div className="glass-card p-10 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No analyses yet
            </p>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Run your first resume check while logged in to see your score history and trend chart
              here.
            </p>
            <Link
              to="/analyzer"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-500 dark:bg-accent-500"
            >
              Analyze a resume
            </Link>
          </div>
        ) : (
          <>
            {/* Score over time chart */}
            <div className="glass-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <TrendingUp className="h-5 w-5 text-accent-500" aria-hidden="true" />
                  <span>Score Over Time</span>
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {items.length} {items.length === 1 ? 'analysis' : 'analyses'}
                </span>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                    <XAxis
                      dataKey="shortDate"
                      tick={{ fontSize: 12, fill: '#94a3b8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: '#94a3b8' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.75rem',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      name="Final Score"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#6366f1' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Side-by-side comparison */}
            {items.length >= 2 && (
              <div className="glass-card p-5 sm:p-6">
                <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <h2 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                    <GitCompareArrows className="h-5 w-5 text-accent-500" aria-hidden="true" />
                    <span>Compare Two Analyses</span>
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Select any 2 entries below ({compareIds.length}/2 selected)
                  </span>
                </div>

                {comparedPair ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {comparedPair.map((entry, idx) => {
                      const other = comparedPair[idx === 0 ? 1 : 0];
                      const delta = (entry.final_score - other.final_score).toFixed(1);
                      return (
                        <div
                          key={entry.id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {entry.job_label || 'Untitled role'}
                            </p>
                            <span className="font-display text-lg font-bold text-accent-600 dark:text-accent-400">
                              {entry.final_score.toFixed(1)}
                              <span className="ml-1.5 text-xs font-medium text-slate-500">
                                ({Number(delta) >= 0 ? `+${delta}` : delta})
                              </span>
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Coverage {entry.keyword_coverage.toFixed(1)}% • Meaning{' '}
                            {entry.semantic_similarity.toFixed(1)}%
                          </p>
                          <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
                            Matched ({entry.matched.length}):{' '}
                            {entry.matched.map((m) => m.keyword).join(', ') || 'None'}
                          </p>
                          <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                            Missing ({entry.missing.length}):{' '}
                            {entry.missing.map((m) => m.keyword).join(', ') || 'None'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click &ldquo;Compare&rdquo; on two cards below to view score and keyword
                    differences side by side.
                  </p>
                )}
              </div>
            )}

            {/* Saved History List */}
            <div className="space-y-4">
              {items.map((item) => {
                const isSelected = compareIds.includes(item.id);
                return (
                  <article key={item.id} className="glass-card p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-center dark:border-slate-800/80">
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          {item.job_label || 'Untitled internship role'}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{formatFullDate(item.created_at)}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="rounded-xl border border-accent-500/30 bg-accent-500/10 px-3.5 py-1.5 text-center">
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            Score
                          </span>
                          <span className="font-display text-lg font-bold tabular-nums text-accent-700 dark:text-accent-300">
                            {item.final_score.toFixed(1)}
                          </span>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                          <span className="text-slate-500 dark:text-slate-400">Coverage: </span>
                          <strong className="tabular-nums text-slate-800 dark:text-slate-100">
                            {item.keyword_coverage.toFixed(1)}%
                          </strong>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700">|</span>
                          <span className="text-slate-500 dark:text-slate-400">Meaning: </span>
                          <strong className="tabular-nums text-slate-800 dark:text-slate-100">
                            {item.semantic_similarity.toFixed(1)}%
                          </strong>
                        </div>

                        {items.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => toggleCompare(item.id)}
                            className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                              isSelected
                                ? 'border-accent-500 bg-accent-500/15 text-accent-700 dark:text-accent-300'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-accent-500/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Compare'}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleDeleteOne(item.id)}
                          aria-label={`Delete analysis for ${item.job_label || 'Untitled internship role'}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-rose-400 hover:text-rose-600 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{busyId === item.id ? 'Deleting...' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="mb-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          Matched ({item.matched.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {item.matched.length > 0 ? (
                            item.matched.map((skill) => (
                              <span
                                key={skill.keyword}
                                className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-200"
                              >
                                {skill.keyword}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">None</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                          Missing ({item.missing.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {item.missing.length > 0 ? (
                            item.missing.map((skill) => (
                              <span
                                key={skill.keyword}
                                className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-200"
                              >
                                {skill.keyword}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">None</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </motion.div>
    </section>
  );
}
