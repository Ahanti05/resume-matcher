import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { SAMPLE_JDS } from '../data/samples';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MIN_JD_CHARS = 50;
const MAX_JD_CHARS = 25000;
const MAX_JOB_LABEL_CHARS = 120;

const LOADING_STEPS = ['Reading PDF', 'Finding keywords', 'Comparing meaning'];

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Analyzer({
  onAnalyze,
  isLoading,
  loadingStepIndex,
  errorMessage,
  isNetworkError,
  onClearError,
  isAuthenticated,
}) {
  const [file, setFile] = useState(null);
  const [jdText, setJdText] = useState('');
  const [jobLabel, setJobLabel] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState('');
  const [sampleLoading, setSampleLoading] = useState(false);
  const fileInputRef = useRef(null);

  const combinedError = localError || errorMessage;

  const validateAndSetFile = (candidate) => {
    setLocalError('');
    onClearError();
    if (!candidate) return;

    const isPdfName = candidate.name.toLowerCase().endsWith('.pdf');
    if (!isPdfName) {
      setLocalError('Only PDF files (.pdf) are supported.');
      return;
    }
    if (candidate.size === 0) {
      setLocalError('This PDF file appears to be empty.');
      return;
    }
    if (candidate.size > MAX_FILE_BYTES) {
      setLocalError('PDF exceeds the 5 MB file size limit.');
      return;
    }
    setFile(candidate);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const dropped = event.dataTransfer?.files?.[0];
    validateAndSetFile(dropped);
  };

  const handleLoadSampleResume = async () => {
    setLocalError('');
    onClearError();
    setSampleLoading(true);
    try {
      const response = await fetch('/samples/sample_resume.pdf');
      if (!response.ok) {
        throw new Error('Could not load sample resume PDF.');
      }
      const blob = await response.blob();
      const sampleFile = new File([blob], 'sample_resume_jordan_rivera.pdf', {
        type: 'application/pdf',
      });
      validateAndSetFile(sampleFile);
    } catch (err) {
      setLocalError(err.message || 'Failed to load sample resume.');
    } finally {
      setSampleLoading(false);
    }
  };

  const runAnalysis = () => {
    setLocalError('');
    onClearError();

    if (!file) {
      setLocalError('Please upload your resume PDF first.');
      return;
    }
    const trimmed = jdText.trim();
    if (trimmed.length < MIN_JD_CHARS) {
      setLocalError(
        `Please paste at least ${MIN_JD_CHARS} characters of the job description so keywords and meaning can be compared.`
      );
      return;
    }
    onAnalyze({ file, jdText: trimmed, jobLabel: jobLabel.trim() });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    runAnalysis();
  };

  return (
    <section id="analyzer" className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45 }}
        className="glass-card p-6 sm:p-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Resume &amp; Job Description Analyzer
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {isAuthenticated
                ? 'Signed in: your score summary and keywords are saved to Dashboard.'
                : 'Guest mode: resume and JD text are processed in memory and never stored.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSampleResume}
            disabled={isLoading || sampleLoading}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-accent-500/30 bg-accent-500/10 px-3 py-1.5 text-xs font-medium text-accent-700 transition hover:bg-accent-500/20 disabled:opacity-50 dark:text-accent-300"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{sampleLoading ? 'Loading sample...' : 'Load sample resume (fictional)'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* PDF Drag & Drop */}
            <div className="flex flex-col">
              <label
                htmlFor="resume-upload-input"
                className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                1. Upload Resume (PDF, max 5 MB)
              </label>

              <div
                role="button"
                tabIndex={0}
                aria-label="Upload resume PDF by clicking or dragging a file here"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex min-h-[210px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
                  isDragging
                    ? 'border-accent-500 bg-accent-500/10'
                    : 'border-slate-300 bg-slate-50/70 hover:border-accent-500/60 dark:border-slate-700 dark:bg-slate-950/50 dark:hover:border-accent-400/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="resume-upload-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="sr-only"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                />

                {file ? (
                  <div className="w-full max-w-xs space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <FileText className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {file.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatBytes(file.size)} • Ready to analyze
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove file</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent-500/10 text-accent-600 dark:text-accent-400">
                      <Upload className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      Drag &amp; drop your PDF here, or{' '}
                      <span className="text-accent-600 underline dark:text-accent-400">browse</span>
                    </p>
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      Text-based PDF only (max 5 MB). Scanned image PDFs cannot be read.
                    </p>
                  </>
                )}
              </div>

              <div className="mt-3">
                <label
                  htmlFor="job-label-input"
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Short job label (optional, saved to history if logged in)
                </label>
                <input
                  id="job-label-input"
                  type="text"
                  maxLength={MAX_JOB_LABEL_CHARS}
                  value={jobLabel}
                  onChange={(e) => setJobLabel(e.target.value)}
                  placeholder="e.g., Backend Intern"
                  className="w-full rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500"
                />
              </div>
            </div>

            {/* Job Description Textarea */}
            <div className="flex flex-col">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="jd-textarea"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  2. Paste Internship Job Description
                </label>
                <span
                  aria-live="polite"
                  className={`text-xs ${
                    jdText.trim().length > 0 && jdText.trim().length < MIN_JD_CHARS
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {jdText.length.toLocaleString()} / {MAX_JD_CHARS.toLocaleString()} chars
                </span>
              </div>

              <textarea
                id="jd-textarea"
                rows={9}
                maxLength={MAX_JD_CHARS}
                value={jdText}
                onChange={(e) => {
                  setJdText(e.target.value);
                  if (localError) setLocalError('');
                  onClearError();
                }}
                placeholder="Paste the software developer internship responsibilities and qualifications here..."
                className="min-h-[210px] w-full flex-1 resize-y rounded-xl border border-slate-300 bg-white/90 p-3.5 text-sm leading-relaxed text-slate-900 placeholder-slate-400 transition focus:border-accent-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500"
              />

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Try sample JD:
                </span>
                {SAMPLE_JDS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      setJdText(sample.text);
                      if (!jobLabel.trim() || SAMPLE_JDS.some((s) => s.label === jobLabel.trim())) {
                        setJobLabel(sample.label);
                      }
                      setLocalError('');
                      onClearError();
                    }}
                    className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-accent-500/40 hover:text-accent-600 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:text-accent-400"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {combinedError && (
            <div
              role="alert"
              className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-700 sm:flex-row sm:items-center dark:text-rose-300"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{combinedError}</span>
              </div>
              {isNetworkError && !localError && (
                <button
                  type="button"
                  onClick={runAnalysis}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-500/40 bg-white/80 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:bg-slate-900 dark:text-rose-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col items-stretch justify-between gap-4 border-t border-slate-200/80 pt-5 sm:flex-row sm:items-center dark:border-slate-800/80">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Minimum {MIN_JD_CHARS} characters required for the job description.
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-accent-600/20 transition hover:bg-accent-500 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-accent-500 dark:hover:bg-accent-400"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <span>Analyze match</span>
              )}
            </button>
          </div>
        </form>

        {/* Loading step indicator + skeleton loader */}
        {isLoading && (
          <div
            aria-live="polite"
            className="mt-8 space-y-5 border-t border-slate-200/80 pt-6 dark:border-slate-800/80"
          >
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
              {LOADING_STEPS.map((label, idx) => {
                const isDone = idx < loadingStepIndex;
                const isActive = idx === loadingStepIndex;
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? 'border-accent-500 bg-accent-500/15 text-accent-700 dark:text-accent-300'
                        : isDone
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : isActive ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-current opacity-50" />
                    )}
                    <span>{label}</span>
                  </div>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="h-28 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/60" />
              <div className="h-28 animate-pulse rounded-xl bg-slate-200/70 sm:col-span-2 dark:bg-slate-800/60" />
            </div>
          </div>
        )}
      </motion.div>
    </section>
  );
}
