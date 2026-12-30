import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { IssueSeverity } from '../../../shared/types.ts';
import { getScoreLabel, getScoreStrokeClass, getScoreTextClass } from '../../utils/format.ts';

interface ScoreRingProps {
  score: number | null;
  size?: number;
  strokeWidth?: number;
}

export function ScoreRing({ score, size = 64, strokeWidth = 6 }: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = score === null ? 0 : Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        {score !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`${getScoreStrokeClass(score)} transition-all duration-500`}
          />
        )}
      </svg>
      <span
        className={`absolute font-mono font-semibold tabular-nums ${
          size >= 76 ? 'text-xl' : 'text-base'
        } ${getScoreTextClass(score)}`}
      >
        {score !== null ? score : '—'}
      </span>
    </div>
  );
}

export function ScoreStatusText({ score }: { score: number | null }) {
  return (
    <span className={`text-xs font-medium ${getScoreTextClass(score)}`}>
      {getScoreLabel(score)}
    </span>
  );
}

export function SeverityLabel({ severity }: { severity: IssueSeverity }) {
  if (severity === 'critical') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5" />
        Critical
      </span>
    );
  }
  if (severity === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5" />
        Warning
      </span>
    );
  }
  if (severity === 'passed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Passed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
      <Info className="w-3.5 h-3.5" />
      Info
    </span>
  );
}

export function AiUnavailableNotice({ error }: { error?: string }) {
  return (
    <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-5 text-sm text-amber-900 dark:text-amber-200">
      <p className="font-medium">AI-generated recommendations are unavailable for this audit.</p>
      <p className="text-xs mt-1 text-amber-800 dark:text-amber-300/90 leading-relaxed">
        {error || 'All crawled SEO, technical, and PageSpeed measurements remain accurate and complete.'}
      </p>
    </div>
  );
}
