import type { AuditReport, SavedAuditSummary } from '../../shared/types.ts';

const THEME_KEY = 'dm-audit-theme';
const HISTORY_KEY = 'dm-audit-history';
const REPORTS_PREFIX = 'dm-audit-report-';
const ACTION_PREFIX = 'dm-audit-actions-';
const MAX_HISTORY = 6;

export type ThemeMode = 'light' | 'dark';

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage access errors
  }
}

export function loadHistory(): SavedAuditSummary[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAuditReport(report: AuditReport): SavedAuditSummary[] {
  const summary: SavedAuditSummary = {
    id: report.id,
    domain: report.domain,
    finalUrl: report.finalUrl,
    crawledAt: report.crawledAt,
    overallScore: report.scores.overall,
    businessType: report.input.businessType,
    mainGoal: report.input.mainGoal,
  };

  try {
    const current = loadHistory().filter((item) => item.id !== report.id);
    const updated = [summary, ...current];
    const evicted = updated.slice(MAX_HISTORY);
    for (const old of evicted) {
      localStorage.removeItem(`${REPORTS_PREFIX}${old.id}`);
      localStorage.removeItem(`${ACTION_PREFIX}${old.id}`);
    }
    const kept = updated.slice(0, MAX_HISTORY);
    localStorage.setItem(`${REPORTS_PREFIX}${report.id}`, JSON.stringify(report));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(kept));
    return kept;
  } catch {
    return [summary];
  }
}

export function loadSavedReport(id: string): AuditReport | null {
  try {
    const raw = localStorage.getItem(`${REPORTS_PREFIX}${id}`);
    if (!raw) return null;
    return JSON.parse(raw) as AuditReport;
  } catch {
    return null;
  }
}

export function deleteSavedReport(id: string): SavedAuditSummary[] {
  try {
    localStorage.removeItem(`${REPORTS_PREFIX}${id}`);
    localStorage.removeItem(`${ACTION_PREFIX}${id}`);
    const kept = loadHistory().filter((item) => item.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(kept));
    return kept;
  } catch {
    return [];
  }
}

export function loadCompletedActions(auditId: string): string[] {
  try {
    const raw = localStorage.getItem(`${ACTION_PREFIX}${auditId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCompletedActions(auditId: string, ids: string[]): void {
  try {
    localStorage.setItem(`${ACTION_PREFIX}${auditId}`, JSON.stringify(ids));
  } catch {
    // Ignore storage access errors
  }
}

const LEADS_KEY = 'dm-audit-download-leads';

export interface DownloadLead {
  name: string;
  email: string;
  phone: string;
  domain: string;
  reportType: string;
  submittedAt: string;
}

export function saveDownloadLead(lead: Omit<DownloadLead, 'submittedAt'>): DownloadLead {
  const entry: DownloadLead = {
    ...lead,
    submittedAt: new Date().toISOString(),
  };
  try {
    const raw = localStorage.getItem(LEADS_KEY);
    const existing: DownloadLead[] = raw ? (JSON.parse(raw) as DownloadLead[]) : [];
    const safeList = Array.isArray(existing) ? existing : [];
    localStorage.setItem(LEADS_KEY, JSON.stringify([entry, ...safeList].slice(0, 100)));
  } catch {
    // Ignore storage access errors
  }
  return entry;
}

export function loadLatestLead(): Pick<DownloadLead, 'name' | 'email' | 'phone'> | null {
  try {
    const raw = localStorage.getItem(LEADS_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw) as DownloadLead[];
    if (!Array.isArray(list) || list.length === 0) return null;
    return { name: list[0].name, email: list[0].email, phone: list[0].phone };
  } catch {
    return null;
  }
}
