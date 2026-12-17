import { useState } from 'react';
import { CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { submitFeedback } from '../api/client';

export default function FeedbackWidget({ onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (rating < 1) {
      setError('Please select a star rating from 1 to 5.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await submitFeedback({ rating, comment });
      setSubmitted(true);
      onSubmitted?.();
    } catch (err) {
      setError(err.message || 'Could not submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="Feedback" className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
      <div className="glass-card p-6">
        {submitted ? (
          <div className="flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              Thanks for sharing anonymous feedback! Only your rating and comment were saved.
            </span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                  <MessageSquare className="h-4 w-4 text-accent-500" aria-hidden="true" />
                  <span>Was this breakdown helpful?</span>
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Anonymous rating only—do not include personal contact details.
                </p>
              </div>

              <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = (hovered || rating) >= value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`Rate ${value} out of 5 stars`}
                      onClick={() => {
                        setRating(value);
                        setError('');
                      }}
                      onMouseEnter={() => setHovered(value)}
                      onMouseLeave={() => setHovered(0)}
                      className="rounded-lg p-1.5 transition hover:scale-110"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          active
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="feedback-comment" className="sr-only">
                Optional short feedback comment
              </label>
              <input
                id="feedback-comment"
                type="text"
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Optional short comment (e.g., missing a framework from my JD)"
                className="flex-1 rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-accent-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-500 disabled:opacity-60 dark:bg-accent-500 dark:hover:bg-accent-400"
              >
                {submitting ? 'Sending...' : 'Send feedback'}
              </button>
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}
