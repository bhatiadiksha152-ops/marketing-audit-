import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUDIT_STAGES,
  type AuditProgressEvent,
  type AuditReport,
  type AuditRequestInput,
  type AuditStageId,
  type AuditStageStatus,
  type SavedAuditSummary,
} from '../shared/types.ts';
import { LandingPage } from './components/LandingPage.tsx';
import { AuditProgressScreen } from './components/AuditProgressScreen.tsx';
import { DashboardShell } from './components/DashboardShell.tsx';
import {
  deleteSavedReport,
  loadCompletedActions,
  loadHistory,
  loadSavedReport,
  loadTheme,
  saveAuditReport,
  saveCompletedActions,
  saveTheme,
  type ThemeMode,
} from './utils/storage.ts';

type AppView = 'landing' | 'progress' | 'dashboard';

type StageStateMap = Record<AuditStageId, { status: AuditStageStatus; message: string }>;

function createInitialStageStates(): StageStateMap {
  const map = {} as StageStateMap;
  for (const stage of AUDIT_STAGES) {
    map[stage.id] = { status: 'pending', message: stage.defaultMessage };
  }
  return map;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [view, setView] = useState<AppView>('landing');
  const [history, setHistory] = useState<SavedAuditSummary[]>(() => loadHistory());
  const [activeReport, setActiveReport] = useState<AuditReport | null>(null);
  const [completedActionIds, setCompletedActionIds] = useState<string[]>([]);

  const [lastInput, setLastInput] = useState<AuditRequestInput | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [progress, setProgress] = useState(0);
  const [currentStageId, setCurrentStageId] = useState<AuditStageId | null>(null);
  const [stageStates, setStageStates] = useState<StageStateMap>(() => createInitialStageStates());
  const [auditError, setAuditError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Cancel any in-flight SSE stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const runAuditStream = useCallback(async (input: AuditRequestInput) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLastInput(input);
    setSubmitError(null);
    setAuditError(null);
    setIsSubmitting(true);
    setProgress(2);
    setCurrentStageId('connecting');
    setStageStates(createInitialStageStates());
    setView('progress');

    try {
      const response = await fetch('/api/audit/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        let message = 'Unable to start the website audit. Please check the URL and try again.';
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) message = payload.error;
        } catch {
          // Keep default error message
        }
        setAuditError(message);
        setIsSubmitting(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';

        for (const chunk of parts) {
          const dataLine = chunk
            .split('\n')
            .find((line) => line.startsWith('data: '));
          if (!dataLine) continue;

          const jsonText = dataLine.slice(6).trim();
          if (!jsonText) continue;

          let event: AuditProgressEvent;
          try {
            event = JSON.parse(jsonText) as AuditProgressEvent;
          } catch {
            continue;
          }

          if (event.type === 'stage' && event.stageId && event.status) {
            setCurrentStageId(event.stageId);
            if (typeof event.progress === 'number') {
              setProgress(event.progress);
            }
            setStageStates((prev) => ({
              ...prev,
              [event.stageId!]: {
                status: event.status!,
                message: event.message || prev[event.stageId!].message,
              },
            }));
          } else if (event.type === 'complete' && event.report) {
            const report = event.report;
            setProgress(100);
            const nextHistory = saveAuditReport(report);
            setHistory(nextHistory);
            setActiveReport(report);
            setCompletedActionIds(loadCompletedActions(report.id));
            setIsSubmitting(false);
            setTimeout(() => {
              setView('dashboard');
            }, 350);
          } else if (event.type === 'error') {
            setAuditError(event.error || 'The audit could not be completed. Please try again.');
            setIsSubmitting(false);
          }
        }
      }

      setIsSubmitting(false);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setIsSubmitting(false);
        return;
      }
      setAuditError('Lost connection to the audit server. Please check your network and try again.');
      setIsSubmitting(false);
    }
  }, []);

  const handleOpenSaved = useCallback((id: string) => {
    const saved = loadSavedReport(id);
    if (!saved) {
      setHistory(deleteSavedReport(id));
      setSubmitError('That saved report is no longer available locally.');
      return;
    }
    setActiveReport(saved);
    setCompletedActionIds(loadCompletedActions(saved.id));
    setView('dashboard');
  }, []);

  const handleDeleteSaved = useCallback((id: string) => {
    setHistory(deleteSavedReport(id));
  }, []);

  const handleCancelAudit = useCallback(() => {
    abortRef.current?.abort();
    setIsSubmitting(false);
    setAuditError(null);
    setView('landing');
  }, []);

  const handleRetryAudit = useCallback(() => {
    if (lastInput) {
      void runAuditStream(lastInput);
    } else {
      setView('landing');
    }
  }, [lastInput, runAuditStream]);

  const handleNewAudit = useCallback(() => {
    setSubmitError(null);
    setAuditError(null);
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleActionComplete = useCallback(
    (actionId: string) => {
      if (!activeReport) return;
      setCompletedActionIds((prev) => {
        const next = prev.includes(actionId)
          ? prev.filter((id) => id !== actionId)
          : [...prev, actionId];
        saveCompletedActions(activeReport.id, next);
        return next;
      });
    },
    [activeReport]
  );

  if (view === 'progress') {
    return (
      <AuditProgressScreen
        targetUrl={lastInput?.url || ''}
        progress={progress}
        stageStates={stageStates}
        currentStageId={currentStageId}
        error={auditError}
        theme={theme}
        onToggleTheme={toggleTheme}
        onCancel={handleCancelAudit}
        onRetry={handleRetryAudit}
      />
    );
  }

  if (view === 'dashboard' && activeReport) {
    return (
      <DashboardShell
        report={activeReport}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNewAudit={handleNewAudit}
        completedActionIds={completedActionIds}
        onToggleActionComplete={handleToggleActionComplete}
      />
    );
  }

  return (
    <LandingPage
      theme={theme}
      onToggleTheme={toggleTheme}
      onStartAudit={(input) => void runAuditStream(input)}
      isSubmitting={isSubmitting}
      submitError={submitError}
      history={history}
      onOpenSaved={handleOpenSaved}
      onDeleteSaved={handleDeleteSaved}
    />
  );
}
