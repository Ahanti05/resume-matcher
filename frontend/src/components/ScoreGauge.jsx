import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/useReducedMotion';

export default function ScoreGauge({ score }) {
  const reducedMotion = usePrefersReducedMotion();
  const [displayScore, setDisplayScore] = useState(reducedMotion ? score : 0);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayScore(score);
      return undefined;
    }

    let frameId = 0;
    const duration = 700;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Number((score * eased).toFixed(1)));
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [score, reducedMotion]);

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const toneClass =
    clamped >= 70
      ? 'text-emerald-600 dark:text-emerald-400'
      : clamped >= 45
        ? 'text-accent-600 dark:text-accent-400'
        : 'text-amber-600 dark:text-amber-400';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        width="140"
        height="140"
        viewBox="0 0 140 140"
        role="img"
        aria-label={`Overall match score ${score} out of 100`}
        className="-rotate-90"
      >
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          strokeWidth="12"
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{
            transition: reducedMotion ? 'none' : 'stroke-dashoffset 700ms ease-out',
          }}
          className="stroke-accent-600 dark:stroke-accent-500"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`font-display text-3xl font-bold tabular-nums ${toneClass}`}>
          {displayScore.toFixed(1)}
        </span>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">/ 100</span>
      </div>
    </div>
  );
}
