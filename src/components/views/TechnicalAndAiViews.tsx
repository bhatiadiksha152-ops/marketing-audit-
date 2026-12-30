import { useState } from 'react';
import { Check, CheckCircle2, Copy, Shield, XCircle } from 'lucide-react';
import type { AuditReport } from '../../../shared/types.ts';
import { AiUnavailableNotice, ScoreRing } from '../ui/ScoreRing.tsx';

function StatusRow({ label, passed, detail }: { label: string; passed: boolean; detail: string }) {
  return (
    <div className="py-3.5 px-5 flex items-start justify-between gap-4">
      <div className="space-y-0.5 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-white">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{detail}</p>
      </div>
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 ${
          passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
        }`}
      >
        {passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
        {passed ? 'OK' : 'Needs attention'}
      </span>
    </div>
  );
}

export function TechnicalSeoView({ report }: { report: AuditReport }) {
  const { technical, pageSpeed } = report;
  const [showRobots, setShowRobots] = useState(false);

  const securityItems = [
    { key: 'Strict-Transport-Security (HSTS)', active: technical.securityHeaders.hsts },
    { key: 'Content-Security-Policy (CSP)', active: technical.securityHeaders.csp },
    { key: 'X-Content-Type-Options', active: technical.securityHeaders.xContentTypeOptions },
    { key: 'X-Frame-Options', active: technical.securityHeaders.xFrameOptions },
    { key: 'Referrer-Policy', active: technical.securityHeaders.referrerPolicy },
  ];

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Technical SEO & Performance
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Crawlability, security basics, broken link sampling, and Google PageSpeed Insights measurements.
        </p>
      </div>

      {/* Google PageSpeed Insights Section */}
      <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
              Google PageSpeed Insights (Mobile)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {pageSpeed.available ? pageSpeed.message : 'Not measured – PageSpeed data unavailable.'}
            </p>
          </div>
        </div>

        {!pageSpeed.available ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 text-sm text-slate-700 dark:text-slate-300">
            <p className="font-medium">Not measured – PageSpeed data unavailable.</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              We never estimate or invent speed scores. Try running the audit again later if Google PageSpeed Insights rate-limited the request.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Performance', score: pageSpeed.performanceScore },
                { label: 'Accessibility', score: pageSpeed.accessibilityScore },
                { label: 'Best Practices', score: pageSpeed.bestPracticesScore },
                { label: 'SEO', score: pageSpeed.seoScore },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                    <p className="font-mono font-semibold text-xl tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {item.score !== null ? item.score : '—'}
                    </p>
                  </div>
                  <ScoreRing score={item.score} size={48} strokeWidth={5} />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
              {[
                { label: 'LCP (Largest Paint)', val: pageSpeed.lcpDisplay },
                { label: 'INP (Interaction)', val: pageSpeed.inpDisplay },
                { label: 'CLS (Layout Shift)', val: pageSpeed.clsDisplay },
                { label: 'FCP (First Paint)', val: pageSpeed.fcpDisplay },
                { label: 'Speed Index', val: pageSpeed.speedIndexDisplay },
              ].map((metric) => (
                <div key={metric.label} className="p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{metric.label}</p>
                  <p className="font-mono font-semibold text-base tabular-nums text-slate-900 dark:text-white mt-1">
                    {metric.val || 'N/A'}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Core Technical Checks */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Crawlability & Technical Checklist
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <StatusRow
            label="HTTPS Encryption"
            passed={technical.httpsEnabled}
            detail={technical.httpsEnabled ? `Served securely via ${technical.finalUrl}` : 'Website did not load over HTTPS.'}
          />
          <StatusRow
            label="HTTP Status & Redirects"
            passed={technical.httpStatus === 200 && technical.redirectCount <= 2}
            detail={`Final HTTP status ${technical.httpStatus} · ${technical.redirectCount} redirect${technical.redirectCount === 1 ? '' : 's'} detected.`}
          />
          <StatusRow
            label="Mobile Viewport Tag"
            passed={technical.mobileViewportConfigured}
            detail={technical.mobileViewportConfigured ? 'Responsive width=device-width viewport tag detected.' : 'No responsive viewport meta tag detected on the homepage.'}
          />
          <StatusRow
            label="Indexability Signals"
            passed={technical.indexabilitySignals.indexable}
            detail={technical.indexabilitySignals.notes.join(' ')}
          />
          <StatusRow
            label="robots.txt"
            passed={technical.robotsTxt.exists && technical.robotsTxt.allowsCrawl}
            detail={
              technical.robotsTxt.exists
                ? `${technical.robotsTxt.allowsCrawl ? 'Found and allows general crawling.' : 'Found, but blocks general crawling.'} ${technical.robotsTxt.sitemapRefs.length > 0 ? `References ${technical.robotsTxt.sitemapRefs.length} sitemap(s).` : ''}`
                : 'No robots.txt file found at the root domain.'
            }
          />
          <StatusRow
            label="XML Sitemap"
            passed={technical.sitemapXml.exists}
            detail={
              technical.sitemapXml.exists
                ? `Found at ${technical.sitemapXml.url} with ${technical.sitemapXml.urlCount} listed URLs.`
                : 'No XML sitemap detected at the standard location.'
            }
          />
          <StatusRow
            label="llms.txt (AI Guide)"
            passed={technical.llmsTxt.exists}
            detail={
              technical.llmsTxt.exists
                ? `Found at ${technical.llmsTxt.url}.`
                : 'Optional /llms.txt file not present yet. Draft available in AI Search Optimization.'
            }
          />
        </div>

        {technical.robotsTxt.exists && technical.robotsTxt.snippet && (
          <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
            <button
              type="button"
              onClick={() => setShowRobots((v) => !v)}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {showRobots ? 'Hide robots.txt preview' : 'Show robots.txt preview'}
            </button>
            {showRobots && (
              <pre className="mt-3 p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto max-h-60">
                {technical.robotsTxt.snippet}
              </pre>
            )}
          </div>
        )}
      </section>

      {/* Broken Links & Security Headers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Broken Link Check
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Safely verified {technical.brokenLinks.checkedCount} sampled link{technical.brokenLinks.checkedCount === 1 ? '' : 's'} from your homepage.
            </p>
          </div>
          {technical.brokenLinks.broken.length === 0 ? (
            <p className="text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              No broken links found among the sampled URLs.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {technical.brokenLinks.broken.map((b, i) => (
                <div key={i} className="py-3 space-y-1">
                  <p className="font-mono text-slate-900 dark:text-white break-all">{b.url}</p>
                  <p className="text-red-700 dark:text-red-400">{b.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            HTTP Security Headers
          </h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {securityItems.map((h) => (
              <li key={h.key} className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-700 dark:text-slate-300">{h.key}</span>
                <span className={`text-xs font-medium ${h.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}>
                  {h.active ? 'Present' : 'Not set'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function AiSearchView({ report }: { report: AuditReport }) {
  const { pages, technical, ai } = report;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const schemaChecks = [
    { label: 'Organization / LocalBusiness Schema', present: pages.some((p) => p.hasOrgSchema || p.hasLocalBusinessSchema) },
    { label: 'FAQPage Schema', present: pages.some((p) => p.hasFaqSchema) },
    { label: 'BreadcrumbList Schema', present: pages.some((p) => p.hasBreadcrumbSchema) },
    { label: 'Article / BlogPosting Schema', present: pages.some((p) => p.hasArticleSchema) },
    { label: 'Product Schema', present: pages.some((p) => p.hasProductSchema) },
  ];

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            AI Search Optimization
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Prepare your website to be clearly understood and cited by AI-powered search and answer engines.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">AI Visibility Score</p>
            <p className="font-mono font-semibold text-lg tabular-nums text-slate-900 dark:text-white">
              {report.scores.aiSearchVisibility}/100
            </p>
          </div>
          <ScoreRing score={report.scores.aiSearchVisibility} size={56} strokeWidth={5} />
        </div>
      </div>

      {/* Schema & Crawler Access Signals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Structured Data (JSON-LD) Signals
          </h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {schemaChecks.map((s) => (
              <li key={s.label} className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-700 dark:text-slate-300 text-xs">{s.label}</span>
                <span className={`text-xs font-medium ${s.present ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                  {s.present ? 'Detected' : 'Missing'}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            AI Crawler Access & llms.txt
          </h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            <div className="py-3 flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-400">llms.txt file</dt>
              <dd className={`font-medium ${technical.llmsTxt.exists ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {technical.llmsTxt.exists ? 'Published' : 'Not detected'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-400">Blocked AI Bots in robots.txt</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {technical.robotsTxt.blockedAiBots.length > 0
                  ? technical.robotsTxt.blockedAiBots.join(', ')
                  : 'None blocked'}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-400">Publicly indexable</dt>
              <dd className="font-medium text-slate-900 dark:text-white">
                {technical.indexabilitySignals.indexable ? 'Yes' : 'Restricted'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {!ai.available ? (
        <AiUnavailableNotice error={ai.error} />
      ) : (
        <>
          <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
              AI Readiness Summary
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {ai.aiSearchOptimization.readinessSummary}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Brand & entity clarity: </span>
              {ai.aiSearchOptimization.entityClarityNote}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3">
              <div>
                <h3 className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2.5">
                  Direct Answer Formatting Tips
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {ai.aiSearchOptimization.directAnswerRecommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-purple-700 dark:text-purple-400 mb-2.5">
                  Recommended Schema Markup
                </h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {ai.aiSearchOptimization.schemaRecommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Draft llms.txt */}
          {ai.aiSearchOptimization.llmsTxtDraft && (
            <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    Ready-to-Use /llms.txt Draft
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Save this text at the root of your website as <span className="font-mono">llms.txt</span> so AI tools can easily summarize your business.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText('llms', ai.aiSearchOptimization.llmsTxtDraft)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {copiedKey === 'llms' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'llms' ? 'Copied' : 'Copy Draft'}
                </button>
              </div>
              <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
                {ai.aiSearchOptimization.llmsTxtDraft}
              </pre>
            </section>
          )}

          {/* Sample FAQ Items */}
          {ai.aiSearchOptimization.sampleFaqItems.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Suggested FAQ Items for AI & Featured Snippets
              </h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                {ai.aiSearchOptimization.sampleFaqItems.map((faq, i) => (
                  <div key={i} className="p-5 space-y-1.5">
                    <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                      {faq.question}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
