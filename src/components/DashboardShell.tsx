import React, { useState } from 'react';
import {
  Bot,
  CheckSquare,
  Download,
  FileSearch,
  FileText,
  KeyRound,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  SearchCheck,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import type { AuditReport, NavSectionId } from '../../shared/types.ts';
import { saveDownloadLead, type ThemeMode } from '../utils/storage.ts';
import { exportReportPdf } from '../utils/exporters.ts';
import { DownloadLeadModal, type LeadFormValues } from './DownloadLeadModal.tsx';
import { DashboardOverview } from './views/DashboardOverview.tsx';
import { WebsiteAuditView } from './views/WebsiteAuditView.tsx';
import { SeoAnalysisView } from './views/SeoAnalysisView.tsx';
import { ContentStrategyView, KeywordResearchView } from './views/ContentAndKeywordViews.tsx';
import { AiSearchView, TechnicalSeoView } from './views/TechnicalAndAiViews.tsx';
import { ActionPlanView, ReportsView } from './views/ActionPlanAndReportsViews.tsx';

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'website-audit', label: 'Website Audit', icon: FileSearch },
  { id: 'seo-analysis', label: 'SEO Analysis', icon: SearchCheck },
  { id: 'content-strategy', label: 'Content Strategy', icon: FileText },
  { id: 'keyword-research', label: 'Keyword Research', icon: KeyRound },
  { id: 'technical-seo', label: 'Technical SEO', icon: Wrench },
  { id: 'ai-search', label: 'AI Search Optimization', icon: Bot },
  { id: 'action-plan', label: 'Action Plan', icon: CheckSquare },
  { id: 'reports', label: 'Reports & Downloads', icon: Download },
];

interface DashboardShellProps {
  report: AuditReport;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNewAudit: () => void;
  completedActionIds: string[];
  onToggleActionComplete: (id: string) => void;
}

export function DashboardShell({
  report,
  theme,
  onToggleTheme,
  onNewAudit,
  completedActionIds,
  onToggleActionComplete,
}: DashboardShellProps) {
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingDownload, setPendingDownload] = useState<{ label: string; run: () => void } | null>(null);

  const handleSelectSection = (id: NavSectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  const handleRequestDownload = (label: string, run: () => void) => {
    setPendingDownload({ label, run });
  };

  const handleConfirmDownload = (values: LeadFormValues) => {
    if (!pendingDownload) return;
    const action = pendingDownload.run;
    saveDownloadLead({
      ...values,
      domain: report.domain,
      reportType: pendingDownload.label,
    });
    setPendingDownload(null);
    action();
  };

  const handleDownloadPdf = () => {
    handleRequestDownload('Full Audit PDF Report', () => exportReportPdf(report, completedActionIds));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
            <SearchCheck className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-sm tracking-tight text-slate-900 dark:text-white truncate">
            Audit Tool
          </span>
        </div>

        <nav aria-label="Audit sections" className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Audited website</p>
          <p className="font-mono text-xs font-medium text-slate-900 dark:text-white truncate">
            {report.domain}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Overall Score: {report.scores.overall}/100
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-xl">
            <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                  <SearchCheck className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Audit Tool
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Audit sections" className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                {report.domain}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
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
              onClick={onNewAudit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>New Audit</span>
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardOverview
              report={report}
              onNavigate={handleSelectSection}
              onDownloadPdf={handleDownloadPdf}
            />
          )}
          {activeSection === 'website-audit' && <WebsiteAuditView report={report} />}
          {activeSection === 'seo-analysis' && <SeoAnalysisView report={report} />}
          {activeSection === 'content-strategy' && <ContentStrategyView report={report} />}
          {activeSection === 'keyword-research' && <KeywordResearchView report={report} />}
          {activeSection === 'technical-seo' && <TechnicalSeoView report={report} />}
          {activeSection === 'ai-search' && <AiSearchView report={report} />}
          {activeSection === 'action-plan' && (
            <ActionPlanView
              report={report}
              completedIds={completedActionIds}
              onToggleComplete={onToggleActionComplete}
            />
          )}
          {activeSection === 'reports' && (
            <ReportsView
              report={report}
              completedIds={completedActionIds}
              onRequestDownload={handleRequestDownload}
            />
          )}
        </main>
      </div>

      <DownloadLeadModal
        isOpen={pendingDownload !== null}
        reportLabel={pendingDownload?.label ?? 'Report'}
        domain={report.domain}
        onClose={() => setPendingDownload(null)}
        onConfirm={handleConfirmDownload}
      />
    </div>
  );
}
