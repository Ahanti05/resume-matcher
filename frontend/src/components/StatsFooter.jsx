import { BarChart3, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function StatsFooter({ stats, loading, error, onRetry }) {
  return (
    <footer className="border-t border-slate-200/80 bg-white/60 py-8 dark:border-slate-800/80 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-5xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1.5">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <BarChart3 className="h-4 w-4 text-accent-500" aria-hidden="true" />
            <span>Live Database Stats</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real counts from <code>GET /stats</code>. No simulated or cached vanity metrics.
          </p>
          <div className="flex items-center gap-4 pt-1 text-xs font-medium text-accent-600 dark:text-accent-400">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              GitHub
            </a>
            <Link to="/about" className="hover:underline">
              README &amp; Limits
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="flex gap-3" aria-label="Loading usage statistics">
            <div className="h-12 w-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-12 w-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-12 w-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Server is waking up or offline, try again.
            </p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-accent-500/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}
          </div>
        ) : (
          <dl className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-center dark:border-slate-800 dark:bg-slate-900">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Analyses
              </dt>
              <dd className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {stats?.total_analyses ?? 0}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-center dark:border-slate-800 dark:bg-slate-900">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Avg Rating
              </dt>
              <dd className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {stats?.average_rating != null ? `${stats.average_rating.toFixed(1)} / 5` : '—'}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-center dark:border-slate-800 dark:bg-slate-900">
              <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Accounts
              </dt>
              <dd className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {stats?.registered_users ?? 0}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </footer>
  );
}
