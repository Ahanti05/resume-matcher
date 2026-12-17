import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { analyzeResume, fetchStats } from './api/client';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { useTheme } from './hooks/useTheme';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Analyzer from './components/Analyzer';
import ResultsDashboard from './components/ResultsDashboard';
import FeedbackWidget from './components/FeedbackWidget';
import AboutLimits from './components/AboutLimits';
import StatsFooter from './components/StatsFooter';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import AccountPage from './pages/AccountPage';

function AppShell() {
  const { theme, toggleTheme } = useTheme();
  const { user, token, isAuthenticated, logout, handleExpiredSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [isNetworkError, setIsNetworkError] = useState(false);

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);

  const stepTimerRef = useRef([]);

  const loadStats = useCallback(async () => {
    try {
      const data = await fetchStats();
      setStats(data);
      setStatsError(false);
    } catch {
      setStatsError(true);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const clearStepTimers = () => {
    stepTimerRef.current.forEach((id) => window.clearTimeout(id));
    stepTimerRef.current = [];
  };

  useEffect(() => () => clearStepTimers(), []);

  const handleAnalyze = async ({ file, jdText, jobLabel }) => {
    clearStepTimers();
    setIsLoading(true);
    setErrorMessage('');
    setIsNetworkError(false);
    setLoadingStepIndex(0);

    stepTimerRef.current.push(
      window.setTimeout(() => setLoadingStepIndex(1), 450),
      window.setTimeout(() => setLoadingStepIndex(2), 950)
    );

    try {
      const data = await analyzeResume({
        file,
        jdText,
        jobLabel,
        token,
        onUnauthorized: () => {
          setResult(null);
          handleExpiredSession();
          navigate('/login', { replace: true });
        },
      });
      setResult(data);
      loadStats();
    } catch (err) {
      setResult(null);
      setErrorMessage(err.message || 'Unable to analyze resume right now.');
      setIsNetworkError(Boolean(err.isNetworkError));
    } finally {
      clearStepTimers();
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    setResult(null);
    setErrorMessage('');
    await logout();
    navigate('/', { replace: true });
  };

  const analyzerBlock = (
    <>
      <Analyzer
        onAnalyze={handleAnalyze}
        isLoading={isLoading}
        loadingStepIndex={loadingStepIndex}
        errorMessage={errorMessage}
        isNetworkError={isNetworkError}
        onClearError={() => {
          setErrorMessage('');
          setIsNetworkError(false);
        }}
        isAuthenticated={isAuthenticated}
      />
      {result && (
        <>
          <ResultsDashboard
            result={result}
            isAuthenticated={isAuthenticated}
            onCopied={() => showToast('Report copied to clipboard.', 'success')}
          />
          <FeedbackWidget onSubmitted={loadStats} />
        </>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        user={user}
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Hero theme={theme} />
                {analyzerBlock}
                <AboutLimits />
              </>
            }
          />
          <Route path="/analyzer" element={analyzerBlock} />
          <Route path="/about" element={<AboutLimits />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage onStatsChanged={loadStats} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountPage
                  onAccountDeleted={() => {
                    setResult(null);
                    loadStats();
                  }}
                />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>

      <StatsFooter stats={stats} loading={statsLoading} error={statsError} onRetry={loadStats} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
