import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, Download, FileWarning, Globe } from 'lucide-react';
import type { AuditReport, NavSectionId } from '../../../shared/types.ts';
import { formatDateTime, formatDuration, formatLocation, getScoreBarColor, isValidClientHref } from '../../utils/format.ts';
import { AiUnavailableNotice, ScoreRing, ScoreStatusText } from '../ui/ScoreRing.tsx';

interface DashboardOverviewProps {
  report: AuditReport;
  onNavigate: (section: NavSectionId) => void;
  onDownloadPdf: () => void;
}

export function DashboardOverview({ report, onNavigate, onDownloadPdf }: DashboardOverviewProps) {
  const { scores, issues, pages, pageSpeed, ai } = report;

  const scoreCards = [
    {
      label: 'Overall Website Score',
      score: scores.overall,
      subtitle: scores.performance === null ? 'Weighted across 4 measured pillars' : 'Weighted across all 5 pillars',
      target: 'dashboard' as NavSectionId,
    },
    {
      label: 'On-Page SEO Score',
      score: scores.onPageSeo,
      subtitle: 'Titles, meta tags, H1s, alts & links',
      target: 'seo-analysis' as NavSectionId,
    },
    {
      label: 'Technical SEO Score',
      score: scores.technicalSeo,
      subtitle: 'HTTPS, crawlability, sitemap & links',
      target: 'technical-seo' as NavSectionId,
    },
    {
      label: 'Content Quality Score',
      score: scores.contentQuality,
      subtitle: 'Word depth, structure & readability',
      target: 'content-strategy' as NavSectionId,
    },
    {
      label: 'Performance Score',
      score: scores.performance,
      subtitle: pageSpeed.available ? 'Google PageSpeed Insights (Mobile)' : 'Not measured – PageSpeed data unavailable.',
      target: 'technical-seo' as NavSectionId,
    },
    {
      label: 'AI Search Visibility Score',
      score: scores.aiSearchVisibility,
      subtitle: 'Schema, llms.txt & AI crawler readiness',
      target: 'ai-search' as NavSectionId,
    },
  ];

  const chartData = [
    { name: 'On-Page SEO', score: scores.onPageSeo },
    { name: 'Technical SEO', score: scores.technicalSeo },
    { name: 'Content', score: scores.contentQuality },
    ...(scores.performance !== null ? [{ name: 'Performance', score: scores.performance }] : []),
    { name: 'AI Search', score: scores.aiSearchVisibility },
  ];

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const passedCount = issues.filter((i) => i.severity === 'passed').length;

  const issueBreakdown = [
    { name: 'Critical', count: criticalCount, fill: '#dc2626' },
    { name: 'Warnings', count: warningCount, fill: '#d97706' },
    { name: 'Info', count: infoCount, fill: '#2563eb' },
    { name: 'Passed', count: passedCount, fill: '#16a34a' },
  ];

  return (
    <div className="space-y-8">
      {/* Audit Header Summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>{report.input.businessType}</span>
            <span aria-hidden="true">·</span>
            <span>{formatLocation(report.input.targetLocation)}</span>
            <span aria-hidden="true">·</span>
            <span>Goal: {report.input.mainGoal}</span>
            <span aria-hidden="true">·</span>
            <span>Audited {formatDateTime(report.crawledAt)} ({formatDuration(report.durationMs)})</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white mt-1.5 tracking-tight">
            {report.domain}
          </h1>
          {isValidClientHref(report.finalUrl) && (
            <a
              href={report.finalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1"
            >
              <Globe className="w-3.5 h-3.5" />
              {report.finalUrl}
            </a>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => onNavigate('action-plan')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            View Action Plan
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 6 Score Cards */}
      <section aria-label="Audit Scores">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {scoreCards.map((card, idx) => (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-blue-700 transition-colors flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono font-semibold text-2xl tabular-nums text-slate-900 dark:text-white">
                    {card.score !== null ? `${card.score}/100` : 'N/A'}
                  </span>
                  <ScoreStatusText score={card.score} />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {card.subtitle}
                </p>
              </div>
              <ScoreRing score={card.score} size={idx === 0 ? 76 : 64} strokeWidth={idx === 0 ? 7 : 6} />
            </button>
          ))}
        </div>
      </section>

      {/* Executive Summary & Quick Facts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
              Executive Summary
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {pages.length} page{pages.length === 1 ? '' : 's'} crawled
            </span>
          </div>

          {ai.available && ai.executiveSummary ? (
            <>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {ai.executiveSummary}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-3">
                    What Is Working Well
                  </h3>
                  <ul className="space-y-2.5">
                    {ai.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300 leading-snug">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-3">
                    Top Priorities to Fix First
                  </h3>
                  <ul className="space-y-2.5">
                    {ai.topPriorities.map((p, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300 leading-snug">
                        <FileWarning className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : (
            <AiUnavailableNotice error={ai.error} />
          )}
        </div>

        {/* Audit Snapshot Metrics */}
        <div className="lg:col-span-4 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white mb-4">
              Crawl Snapshot
            </h2>
            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Pages analyzed</dt>
                <dd className="font-mono font-medium tabular-nums text-slate-900 dark:text-white">{pages.length}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Critical issues</dt>
                <dd className="font-mono font-medium tabular-nums text-red-700 dark:text-red-400">{criticalCount}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Warnings</dt>
                <dd className="font-mono font-medium tabular-nums text-amber-700 dark:text-amber-400">{warningCount}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Passed checks</dt>
                <dd className="font-mono font-medium tabular-nums text-emerald-700 dark:text-emerald-400">{passedCount}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">HTTPS active</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{report.technical.httpsEnabled ? 'Yes' : 'No'}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">llms.txt found</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{report.technical.llmsTxt.exists ? 'Yes' : 'No'}</dd>
              </div>
            </dl>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('website-audit')}
            className="w-full py-2.5 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Inspect All Crawled Pages
          </button>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Score Breakdown by Category
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
            {scores.performance === null
              ? 'Performance omitted because PageSpeed data was unavailable.'
              : 'Measured across SEO, technical health, content, speed, and AI search readiness.'}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#0f172a',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={getScoreBarColor(entry.score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Checks & Issue Severity
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
            Distribution of passed checks, tips, warnings, and critical problems found.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={issueBreakdown} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={72} />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#0f172a',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={32}>
                  {issueBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
