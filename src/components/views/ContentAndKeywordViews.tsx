import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, FileText, Lightbulb } from 'lucide-react';
import type { AuditReport } from '../../../shared/types.ts';
import { AiUnavailableNotice } from '../ui/ScoreRing.tsx';

export function ContentStrategyView({ report }: { report: AuditReport }) {
  const { pages, ai } = report;
  const wordChart = pages.map((p) => ({
    page: p.path && p.path !== '/' ? p.path.slice(0, 18) : 'Homepage',
    words: p.wordCount,
  }));

  const avgWords = Math.round(pages.reduce((sum, p) => sum + p.wordCount, 0) / Math.max(1, pages.length));
  const avgReadingTime = Math.max(1, Math.round(avgWords / 220));

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Content Strategy
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Evaluate content depth, fill topic gaps, and plan new pages aligned with {report.input.mainGoal.toLowerCase()}.
        </p>
      </div>

      {/* Depth Metrics & Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">Average Words per Page</p>
            <p className="font-mono font-semibold text-3xl tabular-nums text-slate-900 dark:text-white mt-1">
              {avgWords}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              ~{avgReadingTime} min average reading time
            </p>
          </div>
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">Content Quality Score</p>
            <p className="font-mono font-semibold text-3xl tabular-nums text-slate-900 dark:text-white mt-1">
              {report.scores.contentQuality}/100
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Based on copy depth, subheadings, and internal links
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Word Count by Crawled Page
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
            Important landing pages typically perform best when they clearly explain benefits, proof, and FAQs (400–1,000+ words).
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wordChart} margin={{ top: 4, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="page" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="words" name="Word Count" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {!ai.available ? (
        <AiUnavailableNotice error={ai.error} />
      ) : (
        <>
          {/* Strengths & Gaps */}
          <section className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
            <div>
              <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Content Assessment
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                {ai.contentStrategy.summary}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-3">
                  Existing Strengths
                </h3>
                <ul className="space-y-2">
                  {ai.contentStrategy.contentStrengths.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-3">
                  Content Gaps to Address
                </h3>
                <ul className="space-y-2">
                  {ai.contentStrategy.contentGaps.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Topic Ideas */}
          <section className="space-y-4">
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
              Recommended Content Topics
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ai.contentStrategy.topicIdeas.map((idea, idx) => (
                <article
                  key={idx}
                  className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {idea.format} · {idea.intent}
                  </div>
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white leading-snug">
                    {idea.title}
                  </h3>
                  <p className="text-xs text-blue-700 dark:text-blue-400">
                    Target keyword: <span className="font-medium">{idea.targetKeyword}</span>
                  </p>
                  <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                    {idea.outlinePoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                    Business value: {idea.businessValue}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Title & Meta Rewrite Suggestions */}
          {ai.contentStrategy.rewritingSuggestions.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                Suggested Title & Meta Description Improvements
              </h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                {ai.contentStrategy.rewritingSuggestions.map((sug, i) => (
                  <div key={i} className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <FileText className="w-3.5 h-3.5" />
                      <span className="font-mono text-slate-800 dark:text-slate-200">{sug.pageUrl}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sug.currentIssue}</span>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Improved Title</p>
                      <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mt-0.5">
                        {sug.improvedTitle}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Improved Meta Description</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {sug.improvedMetaDescription}
                      </p>
                    </div>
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

export function KeywordResearchView({ report }: { report: AuditReport }) {
  const { topKeywords, ai } = report;
  const maxCount = Math.max(1, ...topKeywords.map((k) => k.count));

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          Keyword Research
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Recurring terms extracted directly from your live pages plus tailored keyword opportunities for your audience.
        </p>
      </div>

      {/* Extracted On-Page Keywords */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Keywords Currently Used on Your Website
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Counted directly across all {report.pages.length} crawled page{report.pages.length === 1 ? '' : 's'} (stop words excluded).
          </p>
        </div>

        {topKeywords.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
            Not enough repeating text was detected to extract keyword frequencies.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-5">Keyword / Phrase</th>
                  <th className="py-3 px-4 text-right">Mentions</th>
                  <th className="py-3 px-4 text-right">Density</th>
                  <th className="py-3 px-5 w-48">Relative Usage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {topKeywords.map((kw) => (
                  <tr key={kw.term} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-5 font-medium text-slate-900 dark:text-white">{kw.term}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {kw.count}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {kw.density.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-5">
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${Math.max(8, (kw.count / maxCount) * 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!ai.available ? (
        <AiUnavailableNotice error={ai.error} />
      ) : (
        <>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {ai.keywordResearch.summary}
          </p>

          {/* Primary Keywords */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Primary Keyword Opportunities
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Strategic keywords aligned to your business type, location, and goal.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-5">Keyword</th>
                    <th className="py-3 px-4">Search Intent</th>
                    <th className="py-3 px-4">Relevance</th>
                    <th className="py-3 px-4">Competition</th>
                    <th className="py-3 px-5">Suggested Page</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ai.keywordResearch.primaryKeywords.map((kw, i) => (
                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-5 font-medium text-slate-900 dark:text-white">{kw.keyword}</td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{kw.intent}</td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">{kw.relevance}</td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">{kw.competition}</td>
                      <td className="py-3 px-5 text-xs text-slate-600 dark:text-slate-400">{kw.suggestedPage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Long-tail & Question Keywords */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Long-Tail Keyword Opportunities
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {ai.keywordResearch.longTailOpportunities.map((item, i) => (
                  <div key={i} className="py-3.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-sm text-slate-900 dark:text-white">{item.keyword}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{item.intent}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.contentAngle}</p>
                    <p className="text-xs text-blue-700 dark:text-blue-400">{item.estimatedValue}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Question Keywords People Ask
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use these as FAQ items or H2 subheadings to capture voice and AI search answers.
              </p>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {ai.keywordResearch.questionKeywords.map((q, i) => (
                  <li key={i} className="py-3 text-sm text-slate-800 dark:text-slate-200 leading-snug">
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
