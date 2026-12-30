import { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Search,
  Square,
} from 'lucide-react';
import type { ActionPlanItem, AuditReport } from '../../../shared/types.ts';
import {
  exportActionPlanCsv,
  exportIssuesCsv,
  exportKeywordsCsv,
  exportPagesCsv,
  exportReportJson,
  exportReportPdf,
} from '../../utils/exporters.ts';
import { AiUnavailableNotice } from '../ui/ScoreRing.tsx';

interface ActionPlanViewProps {
  report: AuditReport;
  completedIds: string[];
  onToggleComplete: (id: string) => void;
}

const PRIORITY_STYLES: Record<ActionPlanItem['priority'], string> = {
  Critical: 'text-red-700 dark:text-red-400',
  High: 'text-amber-700 dark:text-amber-400',
  Medium: 'text-blue-700 dark:text-blue-400',
  Low: 'text-slate-600 dark:text-slate-400',
};

export function ActionPlanView({ report, completedIds, onToggleComplete }: ActionPlanViewProps) {
  const [priorityFilter, setPriorityFilter] = useState<'All' | ActionPlanItem['priority']>('All');
  const [query, setQuery] = useState('');
  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const items = report.ai.actionPlan;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (priorityFilter !== 'All' && item.priority !== priorityFilter) return false;
      if (q && !`${item.title} ${item.category} ${item.howToFix} ${item.whyItMatters}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, priorityFilter, query]);

  const doneCount = items.filter((i) => completedSet.has(i.id)).length;
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Action Plan
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Step-by-step improvement roadmap tailored to {report.domain}. Check off tasks as you finish them.
          </p>
        </div>
        {items.length > 0 && (
          <div className="w-full sm:w-56 shrink-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              <span>Progress</span>
              <span className="font-mono font-medium text-slate-900 dark:text-white">
                {doneCount}/{items.length} done ({pct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-600 transition-all duration-300" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>

      {!report.ai.available || items.length === 0 ? (
        <AiUnavailableNotice error={report.ai.error} />
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
              {(['All', 'Critical', 'High', 'Medium', 'Low'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPriorityFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    priorityFilter === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter actions..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No action items match your current filter.
              </div>
            ) : (
              filtered.map((item) => {
                const isDone = completedSet.has(item.id);
                return (
                  <article key={item.id} className={`p-5 transition-colors ${isDone ? 'bg-slate-50/70 dark:bg-slate-950/50' : ''}`}>
                    <div className="flex items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => onToggleComplete(item.id)}
                        aria-label={isDone ? `Mark "${item.title}" as incomplete` : `Mark "${item.title}" as complete`}
                        className="mt-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 shrink-0 cursor-pointer"
                      >
                        {isDone ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className={`font-display font-semibold text-base ${isDone ? 'line-through text-slate-500 dark:text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                            {item.title}
                          </h2>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            <span className={`font-semibold ${PRIORITY_STYLES[item.priority]}`}>{item.priority}</span>
                            {' · '}
                            {item.timeline}
                            {' · '}
                            {item.category}
                            {' · '}
                            Effort: {item.effort}
                          </span>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          <span className="font-medium text-slate-800 dark:text-slate-200">Why it matters:</span> {item.whyItMatters}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          <span className="font-medium text-blue-700 dark:text-blue-400">How to fix it:</span> {item.howToFix}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Expected outcome: {item.expectedOutcome}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function ReportsView({
  report,
  completedIds,
  onRequestDownload,
}: {
  report: AuditReport;
  completedIds: string[];
  onRequestDownload: (label: string, action: () => void) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = async () => {
    const lines = [
      `Digital Marketing Audit Summary: ${report.domain}`,
      `Overall Score: ${report.scores.overall}/100`,
      `On-Page SEO: ${report.scores.onPageSeo}/100`,
      `Technical SEO: ${report.scores.technicalSeo}/100`,
      `Content Quality: ${report.scores.contentQuality}/100`,
      `Performance: ${report.scores.performance !== null ? `${report.scores.performance}/100` : 'Not measured – PageSpeed data unavailable.'}`,
      `AI Search Visibility: ${report.scores.aiSearchVisibility}/100`,
      '',
      report.ai.executiveSummary || '',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Reports & Downloads
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Export your audit as a shareable PDF report, spreadsheet-ready CSV files, or raw JSON data.
        </p>
      </div>

      {/* Primary PDF Card */}
      <section className="p-6 sm:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 text-xs font-semibold">
            <FileText className="w-4 h-4" />
            <span>Client-Ready PDF Report</span>
          </div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Full Digital Marketing Audit PDF ({report.domain})
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Includes the executive summary, all six scores, technical & PageSpeed snapshot, crawled page breakdown, issues with practical solutions, and prioritized action plan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRequestDownload('Full Audit PDF Report', () => exportReportPdf(report, completedIds))}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Download PDF Report
        </button>
      </section>

      {/* CSV & Structured Exports */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-2" />
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Issues & Solutions CSV
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              All {report.issues.length} audit checks with severity, impact, effort, and affected pages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRequestDownload('Issues & Solutions CSV', () => exportIssuesCsv(report))}
            className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Download Issues CSV
          </button>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-2" />
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Crawled Pages CSV
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Page-by-page status codes, titles, meta lengths, word counts, alt text, and schema.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRequestDownload('Crawled Pages CSV', () => exportPagesCsv(report))}
            className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Download Pages CSV
          </button>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <FileSpreadsheet className="w-5 h-5 text-purple-600 dark:text-purple-400 mb-2" />
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Keywords CSV
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Extracted on-page keyword frequencies paired with primary and long-tail opportunities.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRequestDownload('Keywords CSV', () => exportKeywordsCsv(report))}
            className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Download Keywords CSV
          </button>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <FileSpreadsheet className="w-5 h-5 text-amber-600 dark:text-amber-400 mb-2" />
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Action Plan CSV
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Your prioritized roadmap including completed task status from this browser.
            </p>
          </div>
          <button
            type="button"
            disabled={report.ai.actionPlan.length === 0}
            onClick={() => onRequestDownload('Action Plan CSV', () => exportActionPlanCsv(report, completedIds))}
            className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Download Action Plan CSV
          </button>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <FileJson className="w-5 h-5 text-slate-600 dark:text-slate-400 mb-2" />
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Full Audit JSON
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Complete structured audit data for archiving or importing into reporting tools.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRequestDownload('Full Audit JSON', () => exportReportJson(report))}
            className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Download JSON
          </button>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <Copy className="w-5 h-5 text-slate-600 dark:text-slate-400 mb-2" />
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Copy Summary Text
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Quickly paste scores and the executive summary into an email or client slide deck.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopySummary}
            className="w-full py-2 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Summary' : 'Copy Executive Summary'}
          </button>
        </div>
      </section>
    </div>
  );
}
