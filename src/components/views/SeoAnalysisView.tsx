import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AuditReport, IssueSeverity } from '../../../shared/types.ts';
import { SeverityLabel } from '../ui/ScoreRing.tsx';

export function SeoAnalysisView({ report }: { report: AuditReport }) {
  const [filter, setFilter] = useState<'all' | IssueSeverity>('all');
  const homepage = report.pages[0];

  const seoIssues = useMemo(() => {
    const base = report.issues.filter((i) => i.category === 'On-Page SEO' || i.category === 'Content');
    return filter === 'all' ? base : base.filter((i) => i.severity === filter);
  }, [report.issues, filter]);

  const imageChartData = report.pages.map((p) => ({
    page: p.path && p.path !== '/' ? p.path.slice(0, 18) : 'Homepage',
    withAlt: Math.max(0, p.imagesTotal - p.imagesMissingAlt),
    missingAlt: p.imagesMissingAlt,
  }));

  const linkChartData = report.pages.map((p) => ({
    page: p.path && p.path !== '/' ? p.path.slice(0, 18) : 'Homepage',
    internal: p.internalLinksCount,
    external: p.externalLinksCount,
  }));

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          SEO Analysis
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          On-page optimization checks, Google search preview, image alt coverage, and link distribution.
        </p>
      </div>

      {/* SERP Preview */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-1">
          Homepage Search Result Preview
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          How your homepage title and meta description typically appear in Google search results.
        </p>
        <div className="max-w-2xl p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
          <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{homepage.url}</p>
          <p className="text-lg font-medium text-blue-700 dark:text-blue-400 leading-snug">
            {homepage.title || '(Missing page title)'}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {homepage.metaDescription || 'No meta description found. Search engines will pull a snippet automatically from page text.'}
          </p>
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Title length: {homepage.titleLength} characters (ideal 40–60) · Meta description length: {homepage.metaDescriptionLength} characters (ideal 120–155)
        </p>
      </section>

      {/* Filterable SEO Issues */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
            On-Page Checks
          </h2>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
            {(['all', 'critical', 'warning', 'passed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {seoIssues.length === 0 ? (
          <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500 dark:text-slate-400">
            No checks match this filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {seoIssues.map((issue) => (
              <article key={issue.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <SeverityLabel severity={issue.severity} />
                    <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      {issue.title}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {issue.category} · Impact: {issue.impact} · Effort: {issue.effort}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {issue.explanation}
                </p>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  <span className="font-medium text-blue-700 dark:text-blue-400">How to fix:</span> {issue.solution}
                </p>
                {issue.affectedPages.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    Pages: {issue.affectedPages.join(', ')}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-1">
            Image Alt Text Coverage
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Images with alt text compared against images missing alt descriptions.
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={imageChartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="page" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="withAlt" name="With Alt Text" stackId="a" fill="#16a34a" radius={[0, 0, 0, 0]} maxBarSize={40} />
                <Bar dataKey="missingAlt" name="Missing Alt" stackId="a" fill="#d97706" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-1">
            Internal vs External Links
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Count of unique internal and external links detected on each page.
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={linkChartData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="page" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="internal" name="Internal Links" fill="#2563eb" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="external" name="External Links" fill="#7c3aed" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
