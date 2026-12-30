import { AlertTriangle, CheckCircle2, Circle, Loader2, Moon, SearchCheck, Sun, XCircle } from 'lucide-react';
import { AUDIT_STAGES, type AuditStageId, type AuditStageStatus } from '../../shared/types.ts';
import type { ThemeMode } from '../utils/storage.ts';

interface StageState {
  status: AuditStageStatus;
  message: string;
}

interface AuditProgressScreenProps {
  targetUrl: string;
  progress: number;
  stageStates: Record<AuditStageId, StageState>;
  currentStageId: AuditStageId | null;
  error: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onCancel: () => void;
  onRetry: () => void;
}

export function AuditProgressScreen({
  targetUrl,
  progress,
  stageStates,
  currentStageId,
  error,
  theme,
  onToggleTheme,
  onCancel,
  onRetry,
}: AuditProgressScreenProps) {
  let displayHost = targetUrl;
  try {
    displayHost = new URL(targetUrl).hostname.replace(/^www\./i, '');
  } catch {
    displayHost = targetUrl;
  }

  const currentStage = currentStageId ? AUDIT_STAGES.find((s) => s.id === currentStageId) : null;
  const completedCount = AUDIT_STAGES.filter(
    (s) => stageStates[s.id]?.status === 'completed' || stageStates[s.id]?.status === 'warning'
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <SearchCheck className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base tracking-tight whitespace-nowrap">
              Digital Marketing Audit Tool
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              Back
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Live Audit in Progress
              </p>
              <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-1 truncate">
                Auditing {displayHost}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {error
                  ? 'The audit stopped before completing.'
                  : currentStage
                    ? currentStage.label
                    : 'Preparing audit pipeline...'}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono font-semibold text-2xl tabular-nums text-slate-900 dark:text-white">
                {Math.round(progress)}%
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {completedCount} of {AUDIT_STAGES.length} steps
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-8">
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${
                error ? 'bg-red-600' : 'bg-blue-600'
              }`}
              style={{ width: `${Math.max(2, Math.min(100, progress))}%` }}
            />
          </div>

          {error && (
            <div role="alert" className="mb-6 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 flex items-start gap-3">
              <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-2 flex-1">
                <p className="text-sm font-medium text-red-800 dark:text-red-300">
                  {error}
                </p>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onRetry}
                    className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Try Again
                  </button>
                  <button
                    type="button"
                    onClick={onCancel}
                    className="px-4 py-1.5 rounded-lg border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium hover:bg-red-100/60 dark:hover:bg-red-900/30 transition-colors cursor-pointer"
                  >
                    Edit URL
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 9 Real Audit Stages */}
          <ol className="divide-y divide-slate-100 dark:divide-slate-800">
            {AUDIT_STAGES.map((stage, index) => {
              const state = stageStates[stage.id] ?? { status: 'pending', message: stage.defaultMessage };
              const isActive = state.status === 'in_progress' && !error;
              const isDone = state.status === 'completed';
              const isWarning = state.status === 'warning';

              return (
                <li key={stage.id} className="py-3.5 flex items-start gap-3.5">
                  <div className="mt-0.5 shrink-0">
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : isWarning ? (
                      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    ) : isActive ? (
                      <Loader2 className="w-5 h-5 text-blue-600 dark:text-blue-400 animate-spin" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-slate-700" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          isDone || isActive
                            ? 'text-slate-900 dark:text-white'
                            : isWarning
                              ? 'text-amber-800 dark:text-amber-300'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {index + 1}. {stage.label}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                        {isDone ? 'Done' : isWarning ? 'Skipped' : isActive ? 'Running' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {state.message || stage.defaultMessage}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </main>
    </div>
  );
}
