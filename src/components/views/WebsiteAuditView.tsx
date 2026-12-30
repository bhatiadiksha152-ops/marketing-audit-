import React, { useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import type { AuditReport } from '../../../shared/types.ts';
import { isValidClientHref } from '../../utils/format.ts';

export function WebsiteAuditView({ report }: { report: AuditReport }) {
  const [expandedUrl, setExpandedUrl] = useState<string | null>(report.pages[0]?.url ?? null);

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Website Audit
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Page-by-page crawl inspection covering the homepage and up to five relevant internal pages.
        </p>
      </div>

      {/* Summary metrics row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pages Crawled</p>
          <p className="font-mono font-semibold text-2xl tabular-nums text-slate-900 dark:text-white mt-1">
            {report.pages.length}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Words Found</p>
          <p className="font-mono font-semibold text-2xl tabular-nums text-slate-900 dark:text-white mt-1">
            {report.pages.reduce((s, p) => s + p.wordCount, 0).toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Images Missing Alt</p>
          <p className="font-mono font-semibold text-2xl tabular-nums text-slate-900 dark:text-white mt-1">
            {report.pages.reduce((s, p) => s + p.imagesMissingAlt, 0)}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg. Response Time</p>
          <p className="font-mono font-semibold text-2xl tabular-nums text-slate-900 dark:text-white mt-1">
            {Math.round(report.pages.reduce((s, p) => s + p.fetchTimeMs, 0) / Math.max(1, report.pages.length))} ms
          </p>
        </div>
      </div>

      {/* Expandable Crawled Pages Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Page Path</th>
                <th className="py-3 px-3 text-right">Status</th>
                <th className="py-3 px-3 text-right">Title Chars</th>
                <th className="py-3 px-3 text-right">Meta Chars</th>
                <th className="py-3 px-3 text-right">H1</th>
                <th className="py-3 px-3 text-right">Words</th>
                <th className="py-3 px-3 text-right">Missing Alt</th>
                <th className="py-3 px-4 text-right">Schema</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {report.pages.map((page) => {
                const isOpen = expandedUrl === page.url;
                return (
                  <React.Fragment key={page.url}>
                    <tr
                      onClick={() => setExpandedUrl(isOpen ? null : page.url)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white max-w-[260px]">
                        <div className="flex items-center gap-2 min-w-0">
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="font-mono text-xs truncate">{page.path || '/'}</span>
                        </div>
                      </td>
                      <td className={`py-3 px-3 text-right font-mono tabular-nums text-xs ${page.statusCode < 400 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                        {page.statusCode}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                        {page.titleLength}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                        {page.metaDescriptionLength}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                        {page.h1s.length}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                        {page.wordCount}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono tabular-nums text-xs ${page.imagesMissingAlt > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-600 dark:text-slate-400'}`}>
                        {page.imagesMissingAlt}/{page.imagesTotal}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-slate-600 dark:text-slate-400">
                        {page.jsonLdTypes.length > 0 ? `${page.jsonLdTypes.length} type${page.jsonLdTypes.length === 1 ? '' : 's'}` : 'None'}
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-slate-50/70 dark:bg-slate-950/60">
                        <td colSpan={8} className="p-5">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                            <div className="space-y-3">
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">Page Title</span>
                                  {isValidClientHref(page.url) && (
                                    <a
                                      href={page.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                                    >
                                      Open Page <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {page.title || 'Missing title tag'}
                                </p>
                              </div>

                              <div>
                                <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Meta Description</span>
                                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                                  {page.metaDescription || 'Missing meta description'}
                                </p>
                              </div>

                              <div className="grid grid-cols-2 gap-3 pt-1">
                                <div>
                                  <span className="text-slate-500 dark:text-slate-400 block">Canonical URL</span>
                                  <span className="font-mono text-slate-800 dark:text-slate-200 break-all">
                                    {page.canonicalUrl || 'Not set'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 dark:text-slate-400 block">Meta Robots</span>
                                  <span className="font-mono text-slate-800 dark:text-slate-200">
                                    {page.metaRobots || 'Default (index, follow)'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 dark:text-slate-400 block">Internal Links</span>
                                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                                    {page.internalLinksCount}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 dark:text-slate-400 block">External Links</span>
                                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                                    {page.externalLinksCount}
                                  </span>
                                </div>
                              </div>

                              <div>
                                <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">Open Graph Tags</span>
                                <p className="text-slate-600 dark:text-slate-400">
                                  og:title: {page.openGraph.title ? 'Present' : 'Missing'} · og:description:{' '}
                                  {page.openGraph.description ? 'Present' : 'Missing'} · og:image:{' '}
                                  {page.openGraph.image ? 'Present' : 'Missing'}
                                </p>
                              </div>

                              <div>
                                <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">JSON-LD Structured Data</span>
                                <p className="text-slate-600 dark:text-slate-400">
                                  {page.jsonLdTypes.length > 0 ? page.jsonLdTypes.join(', ') : 'No structured data detected on this page.'}
                                </p>
                              </div>
                            </div>

                            <div className="space-y-3">
                              <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                                Heading Structure ({page.headingOutline.length} detected)
                              </span>
                              {page.headingOutline.length === 0 ? (
                                <p className="text-slate-500 dark:text-slate-400">No headings found on this page.</p>
                              ) : (
                                <ul className="max-h-60 overflow-y-auto space-y-1.5 pr-2">
                                  {page.headingOutline.slice(0, 20).map((h, i) => (
                                    <li key={i} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                                      <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400 w-6 shrink-0">
                                        {h.level}
                                      </span>
                                      <span className="leading-snug">{h.text}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
