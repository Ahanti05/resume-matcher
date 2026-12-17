import { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ShieldCheck } from 'lucide-react';

const HeroCanvas = lazy(() => import('./HeroCanvas'));

export default function Hero({ theme }) {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-slate-200/70 py-16 sm:py-24 dark:border-slate-800/70"
    >
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-accent-500/10 blur-3xl dark:bg-accent-500/15"
      />

      <Suspense fallback={null}>
        <HeroCanvas theme={theme} />
      </Suspense>

      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent-500/30 bg-accent-500/10 px-3.5 py-1 text-xs font-medium text-accent-700 dark:text-accent-300"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Built for software engineering internship applicants • In-memory only</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl md:text-6xl dark:text-white"
        >
          See how your resume matches the internship{' '}
          <span className="text-accent-600 dark:text-accent-400">before you apply.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300"
        >
          Upload your PDF resume and paste the job description to get an honest, formula-backed
          match score, missing JD skills, and practical fix tips—without storing your data.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18 }}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <a
            href="#analyzer"
            className="inline-flex items-center gap-2 rounded-xl bg-accent-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-accent-600/25 transition hover:-translate-y-0.5 hover:bg-accent-500 focus-visible:outline-none dark:bg-accent-500 dark:hover:bg-accent-400"
          >
            <span>Check my resume</span>
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="#about-limits"
            className="inline-flex items-center rounded-xl border border-slate-300 bg-white/80 px-5 py-3.5 text-sm font-medium text-slate-700 transition hover:border-accent-500/40 hover:text-accent-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-accent-400/50 dark:hover:text-accent-400"
          >
            How scoring works
          </a>
        </motion.div>
      </div>
    </section>
  );
}
