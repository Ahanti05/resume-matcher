import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FileCheck2, LayoutDashboard, LogOut, Menu, Moon, Settings, Sun, X } from 'lucide-react';

function UserInitialAvatar({ email }) {
  const initial = (email || 'U').trim().charAt(0).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-600 text-xs font-bold text-white shadow-sm dark:bg-accent-500"
    >
      {initial}
    </span>
  );
}

export default function Navbar({ theme, onToggleTheme, user, isAuthenticated, onLogout }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition ${
      isActive
        ? 'text-accent-600 dark:text-accent-400'
        : 'text-slate-600 hover:text-accent-600 dark:text-slate-300 dark:hover:text-accent-400'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-slate-50/85 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/85">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 dark:text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-600 text-white shadow-sm shadow-accent-600/30 dark:bg-accent-500">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display">Resume Matcher</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden items-center gap-4 md:flex">
          <NavLink to="/analyzer" className={navLinkClass}>
            Analyzer
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About &amp; Limits
          </NavLink>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-3 border-l border-slate-200 pl-4 dark:border-slate-800">
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-accent-600 text-white dark:bg-accent-500'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-accent-500/50 hover:text-accent-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-accent-400'
                  }`
                }
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dashboard</span>
              </NavLink>

              <Link
                to="/account"
                title={user.email}
                aria-label="Account settings"
                className="inline-flex items-center gap-2 rounded-lg px-2 py-1 transition hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
              >
                <UserInitialAvatar email={user.email} />
                <Settings
                  className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
              </Link>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-rose-400 hover:text-rose-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-4 dark:border-slate-800">
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:text-accent-600 dark:text-slate-200 dark:hover:text-accent-400"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-accent-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-accent-600/20 transition hover:bg-accent-500 dark:bg-accent-500 dark:hover:bg-accent-400"
              >
                Sign up
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-accent-500/50 hover:text-accent-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-accent-400/50 dark:hover:text-accent-400"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200/70 bg-slate-50 px-4 py-4 md:hidden dark:border-slate-800/70 dark:bg-slate-950">
          <div className="flex flex-col gap-3">
            <NavLink
              to="/analyzer"
              onClick={() => setMobileMenuOpen(false)}
              className={navLinkClass}
            >
              Analyzer
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileMenuOpen(false)} className={navLinkClass}>
              About &amp; Limits
            </NavLink>

            {isAuthenticated && user ? (
              <div className="space-y-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <UserInitialAvatar email={user.email} />
                  <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {user.email}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3 py-2 text-xs font-semibold text-white dark:bg-accent-500"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Account</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white py-2 text-center text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 rounded-lg bg-accent-600 py-2 text-center text-xs font-semibold text-white dark:bg-accent-500"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
