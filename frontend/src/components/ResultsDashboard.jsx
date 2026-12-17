import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Copy,
  Info,
  LayoutDashboard,
  Lightbulb,
  Tag,
  UserPlus,
} from 'lucide-react';
import ScoreGauge from './ScoreGauge';

function groupByCategory(items) {
  return items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item.keyword);
    return acc;
  }, {});
}

function buildTextReport(result) {
  const matchedList =
    result.matched.length > 0 ? result.matched.map((m) => m.keyword).join(', ') : 'None';
  const missingList =
    result.missing.length > 0
      ? result.missing.map((m) => `${m.keyword} (${m.category})`).join(', ')
      : 'None';
  const tipsList = result.tips
    .map((t, i) => `${i + 1}. [${t.category}] ${t.title}: ${t.detail}`)
    .join('\n');

  return [
    `Resume Matcher Report`,
    `Overall Score: ${result.score}/100`,
    `Keyword Coverage (60%): ${result.keyword_coverage}% (${result.breakdown.matched_keywords_count}/${result.breakdown.total_jd_keywords_count} JD keywords)`,
    `Meaning Similarity (40%): ${result.semantic_similarity}%`,
    `Extracted Resume Words: ${result.word_count}`,
    ``,
    `Matched JD Keywords: ${matchedList}`,
    `Missing JD Keywords: ${missingList}`,
    ``,
    `Fix Tips:`,
    tipsList,
    ``,
    `Note: ${result.limits}`,
  ].join('\n');
}

export default function ResultsDashboard({ result, isAuthenticated, onCopied }) {
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const missingGrouped = useMemo(() => groupByCategory(result.missing), [result.missing]);
  const missingCategories = Object.keys(missingGrouped);

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildTextReport(result));
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <motion.section
      aria-label="Match results"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-5xl px-4 pb-8 sm:px-6"
    >
      <div className="glass-card space-y-8 p-6 sm:p-8">
        {/* Non-blocking guest banner */}
        {!isAuthenticated && (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-accent-500/30 bg-accent-500/10 px-4 py-3 text-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <UserPlus
                className="h-4 w-4 shrink-0 text-accent-600 dark:text-accent-400"
                aria-hidden="true"
              />
              <span>Create a free account to save your score history</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/register"
                className="rounded-lg bg-accent-600 px-3 py-1.5 font-semibold text-white transition hover:bg-accent-500 dark:bg-accent-500"
              >
                Create free account
              </Link>
              <Link
                to="/login"
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Login
              </Link>
            </div>
          </div>
        )}

        {/* Header + Copy */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center dark:border-slate-800/80">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Match Breakdown
              </h2>
              {result.saved_to_history && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                >
                  <LayoutDashboard className="h-3 w-3" aria-hidden="true" />
                  <span>Saved to Dashboard</span>
                </Link>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Extracted {result.word_count.toLocaleString()} words from your PDF
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-accent-500/50 hover:text-accent-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-accent-400"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <span>Copied report</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy report as text</span>
              </>
            )}
          </button>
        </div>

        {/* Score Gauge + Two Sub-Bars */}
        <div className="grid items-center gap-8 md:grid-cols-3">
          <div className="flex flex-col items-center rounded-xl border border-slate-200/70 bg-slate-50/70 p-5 text-center dark:border-slate-800/70 dark:bg-slate-950/50">
            <ScoreGauge score={result.score} />
            <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
              Combined Match Score
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              60% keywords + 40% meaning
            </p>
          </div>

          <div className="space-y-5 md:col-span-2">
            {/* Keyword coverage bar */}
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 dark:border-slate-800/70 dark:bg-slate-950/40">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  Keyword Coverage (60% weight)
                </span>
                <span className="font-display font-bold tabular-nums text-accent-600 dark:text-accent-400">
                  {result.keyword_coverage.toFixed(1)}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Keyword coverage percentage"
                aria-valuenow={Math.round(result.keyword_coverage)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
              >
                <div
                  className="h-full rounded-full bg-accent-600 transition-all duration-700 dark:bg-accent-500"
                  style={{ width: `${Math.min(100, result.keyword_coverage)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                Your resume matched{' '}
                <strong>
                  {result.breakdown.matched_keywords_count} of{' '}
                  {result.breakdown.total_jd_keywords_count}
                </strong>{' '}
                curated tech and soft skills found in the job description.
              </p>
            </div>

            {/* Meaning similarity bar */}
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 dark:border-slate-800/70 dark:bg-slate-950/40">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  Meaning Similarity (40% weight)
                </span>
                <span className="font-display font-bold tabular-nums text-accent-600 dark:text-accent-400">
                  {result.semantic_similarity.toFixed(1)}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Meaning similarity percentage"
                aria-valuenow={Math.round(result.semantic_similarity)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
              >
                <div
                  className="h-full rounded-full bg-accent-500/80 transition-all duration-700 dark:bg-accent-400"
                  style={{ width: `${Math.min(100, result.semantic_similarity)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                Measures how closely the overall phrasing and context of your resume align with the
                job description using <code>all-MiniLM-L6-v2</code> text embeddings.
              </p>
            </div>
          </div>
        </div>

        {/* Matched & Missing Keywords */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Matched */}
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              <Tag className="h-4 w-4" aria-hidden="true" />
              <span>Matched JD Keywords ({result.matched.length})</span>
            </h3>
            {result.matched.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {result.matched.map((item) => (
                  <span
                    key={item.keyword}
                    className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-200"
                  >
                    {item.keyword}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                No curated skills from the job description were detected in your PDF.
              </p>
            )}
          </div>

          {/* Missing grouped by category */}
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
              <Tag className="h-4 w-4" aria-hidden="true" />
              <span>Missing JD Keywords ({result.missing.length})</span>
            </h3>
            {missingCategories.length > 0 ? (
              <div className="mt-3 space-y-3">
                {missingCategories.map((category) => (
                  <div key={category}>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {category}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {missingGrouped[category].map((keyword) => (
                        <span
                          key={keyword}
                          className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-200"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                Great coverage—no missing skills detected from our curated dictionary for this JD.
              </p>
            )}
          </div>
        </div>

        {/* Rule-based Fix Tips */}
        <div>
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <Lightbulb className="h-4 w-4 text-accent-500" aria-hidden="true" />
            <span>Actionable Fix Tips</span>
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {result.tips.map((tip, idx) => (
              <article
                key={`${tip.category}-${idx}`}
                className="rounded-xl border border-slate-200/80 bg-white/70 p-4 transition hover:border-accent-500/40 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <span className="inline-block rounded-md bg-accent-500/10 px-2 py-0.5 text-[11px] font-semibold text-accent-700 dark:text-accent-300">
                  {tip.category}
                </span>
                <h4 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {tip.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {tip.detail}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Expandable Formula Panel */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/50">
          <button
            type="button"
            aria-expanded={formulaOpen}
            onClick={() => setFormulaOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            <span className="flex items-center gap-2">
              <Info className="h-4 w-4 text-accent-500" aria-hidden="true" />
              <span>How this score is calculated</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${formulaOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {formulaOpen && (
            <div className="space-y-2 border-t border-slate-200/80 px-4 py-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <p className="font-mono text-slate-800 dark:text-slate-100">
                {result.breakdown.formula}
              </p>
              <p>
                With your inputs: <code>0.6 × {result.keyword_coverage.toFixed(1)}%</code> +{' '}
                <code>0.4 × {result.semantic_similarity.toFixed(1)}%</code> ={' '}
                <strong>{result.score.toFixed(1)} / 100</strong>.
              </p>
              <p>{result.limits}</p>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
