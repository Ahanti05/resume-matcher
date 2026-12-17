import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, Lock, Mail, Settings, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AccountPage({ onAccountDeleted }) {
  const { user, removeAccount } = useAuth();
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDeleteAccount = async () => {
    setError('');
    setDeleting(true);
    try {
      await removeAccount();
      onAccountDeleted?.();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not delete account right now.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section aria-label="Account settings" className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="glass-card space-y-6 p-6 sm:p-8"
      >
        <div>
          <h1 className="font-display flex items-center gap-2.5 text-2xl font-bold text-slate-900 dark:text-white">
            <Settings className="h-6 w-6 text-accent-500" aria-hidden="true" />
            <span>Account Settings</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Manage your account and stored score history.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Signed-in email</span>
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{user?.email}</p>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-accent-500/25 bg-accent-500/10 p-4 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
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
            className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="border-t border-slate-200/80 pt-5 dark:border-slate-800/80">
          <h2 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Danger zone</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Permanently delete your account and every saved analysis in your history.
          </p>

          {confirmOpen ? (
            <div className="mt-4 space-y-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
              <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
                Are you sure? This permanently removes your email and all saved score history.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteAccount}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
                >
                  {deleting ? 'Deleting account...' : 'Yes, permanently delete account'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete account</span>
            </button>
          )}
        </div>
      </motion.div>
    </section>
  );
}
