import { motion } from 'framer-motion';
import { CheckCircle2, Lock, XCircle } from 'lucide-react';

export default function AboutLimits() {
  return (
    <section id="about-limits" className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45 }}
        className="space-y-6"
      >
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            About &amp; Honest Limits
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Resume Matcher is a transparent screening helper—not a magic hiring predictor.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="glass-card p-6">
            <h3 className="flex items-center gap-2 text-base font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>What this tool can do</span>
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li>
                • Extract text from standard PDF resumes and check skills explicitly requested in
                the job description.
              </li>
              <li>
                • Normalize common aliases (such as <code>js</code> → <code>JavaScript</code>,{' '}
                <code>node</code> → <code>Node.js</code>, <code>react.js</code> → <code>React</code>
                ).
              </li>
              <li>
                • Compute semantic similarity with <code>all-MiniLM-L6-v2</code> embeddings and let
                logged-in users track score progress over time.
              </li>
            </ul>
          </div>

          <div className="glass-card p-6">
            <h3 className="flex items-center gap-2 text-base font-semibold text-amber-700 dark:text-amber-300">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>What this tool cannot do</span>
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li>• Read scanned image PDFs without embedded text (no OCR is run).</li>
              <li>• Measure code quality, GitHub portfolio depth, GPA, or interview readiness.</li>
              <li>
                • Guarantee an ATS pass or recruiter callback—every company weighs criteria
                differently.
              </li>
            </ul>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-accent-500/30 bg-accent-500/10 p-5 text-sm text-slate-800 dark:text-slate-200">
          <Lock
            className="mt-0.5 h-5 w-5 shrink-0 text-accent-600 dark:text-accent-400"
            aria-hidden="true"
          />
          <div>
            <strong className="font-semibold">Privacy note:</strong> Resume and job description text
            are processed in memory and never stored. If you create an account, we store only your
            email, a hashed password, and your score history.
          </div>
        </div>
      </motion.div>
    </section>
  );
}
