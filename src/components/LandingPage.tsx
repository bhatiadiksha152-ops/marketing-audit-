import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Clock,
  Globe,
  Moon,
  SearchCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  AuditRequestInput,
  BusinessType,
  MainBusinessGoal,
  SavedAuditSummary,
  TargetAudience,
} from '../../shared/types.ts';
import type { ThemeMode } from '../utils/storage.ts';
import { formatDateTime, getScoreTextClass, validateUrlClient } from '../utils/format.ts';

const HERO_IMAGE_PATH = '/src/assets/images/audit_workspace_banner_1798609126322.jpg';

const BUSINESS_TYPES: BusinessType[] = [
  'Digital Marketing',
  'E-commerce',
  'Education',
  'Healthcare',
  'Food & Restaurant',
  'Technology',
  'Fashion & Lifestyle',
  'Professional Services',
  'Other',
];

const TARGET_AUDIENCES: TargetAudience[] = [
  'Students',
  'Business Owners',
  'Professionals',
  'Freelancers',
  'General Consumers',
  'Custom Audience',
];

const MAIN_GOALS: MainBusinessGoal[] = [
  'Generate Leads',
  'Increase Sales',
  'Increase Website Traffic',
  'Improve Brand Awareness',
  'Increase Conversions',
];

interface LandingPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStartAudit: (input: AuditRequestInput) => void;
  isSubmitting: boolean;
  submitError: string | null;
  history: SavedAuditSummary[];
  onOpenSaved: (id: string) => void;
  onDeleteSaved: (id: string) => void;
}

export function LandingPage({
  theme,
  onToggleTheme,
  onStartAudit,
  isSubmitting,
  submitError,
  history,
  onOpenSaved,
  onDeleteSaved,
}: LandingPageProps) {
  const [url, setUrl] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('Digital Marketing');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('Business Owners');
  const [customAudience, setCustomAudience] = useState('');
  const [mainGoal, setMainGoal] = useState<MainBusinessGoal>('Generate Leads');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateUrlClient(url);
    if (!check.valid) {
      setUrlError(check.error || 'Please enter a valid website URL.');
      return;
    }
    setUrlError(null);
    setUrl(check.normalized);
    onStartAudit({
      url: check.normalized,
      businessType,
      targetLocation: {
        country: country.trim(),
        city: city.trim(),
        region: region.trim(),
      },
      targetAudience,
      customAudience: targetAudience === 'Custom Audience' ? customAudience.trim() : '',
      mainGoal,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Top Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
              <SearchCheck className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              Digital Marketing Audit Tool
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#audit-form" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Run Audit
            </a>
            <a href="#what-we-check" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              What We Check
            </a>
            {history.length > 0 && (
              <a href="#recent-audits" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
                Recent Audits
              </a>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors shrink-0"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <a
              href="#audit-form"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Start Audit
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Split Section */}
        <section id="audit-form" className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Editorial Column */}
            <div className="lg:col-span-6 space-y-6 lg:pt-2">
              <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                Analyze Your Website. Improve Your Visibility. Grow Your Business.
              </p>

              <h1 className="font-display font-bold text-slate-900 dark:text-white tracking-tight leading-[1.12] text-[clamp(2.1rem,3.6vw,3.25rem)]">
                Get a Complete Digital Marketing Audit of Your Website
              </h1>

              <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                Discover SEO problems, improve website performance, find new content opportunities and prepare your website for AI-powered search.
              </p>

              {/* Editorial studio visual */}
              <div className="pt-2">
                <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  {!imageError ? (
                    <img
                      src={HERO_IMAGE_PATH}
                      alt="Clean architectural studio prisms symbolizing clear digital marketing insights"
                      referrerPolicy="no-referrer"
                      onError={() => setImageError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-slate-100 to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400 p-6">
                      <BarChart3 className="w-10 h-10 mb-2 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-medium">Website SEO, Performance & AI Search Intelligence</span>
                    </div>
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Live website crawling · Google PageSpeed Insights · AI search readiness · Downloadable PDF & CSV reports
                </p>
              </div>
            </div>

            {/* Right Audit Form Card */}
            <div className="lg:col-span-6">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-sm space-y-5"
              >
                <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h2 className="font-display font-semibold text-xl text-slate-900 dark:text-white">
                    Run a Website Audit
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Enter your public website URL and business details for tailored recommendations.
                  </p>
                </div>

                {/* 1. Website URL */}
                <div>
                  <label htmlFor="audit-url" className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                    Website URL <span className="text-red-600 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="audit-url"
                      type="text"
                      inputMode="url"
                      value={url}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        if (urlError) setUrlError(null);
                      }}
                      placeholder="example.com"
                      disabled={isSubmitting}
                      className={`w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                        urlError
                          ? 'border-red-500 focus:ring-red-500/20'
                          : 'border-slate-300 dark:border-slate-700 focus:border-blue-600 focus:ring-blue-600/20'
                      }`}
                    />
                  </div>
                  {urlError ? (
                    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{urlError}</p>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      We add https:// automatically if you leave it off.
                    </p>
                  )}
                </div>

                {/* 2. Business Type & 5. Main Goal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="business-type" className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                      Business Type
                    </label>
                    <select
                      id="business-type"
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                      disabled={isSubmitting}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    >
                      {BUSINESS_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="main-goal" className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                      Main Business Goal
                    </label>
                    <select
                      id="main-goal"
                      value={mainGoal}
                      onChange={(e) => setMainGoal(e.target.value as MainBusinessGoal)}
                      disabled={isSubmitting}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    >
                      {MAIN_GOALS.map((goal) => (
                        <option key={goal} value={goal}>
                          {goal}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3. Target Location */}
                <div>
                  <span className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                    Target Location <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(optional)</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      aria-label="Target country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Country"
                      disabled={isSubmitting}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    />
                    <input
                      type="text"
                      aria-label="Target city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      disabled={isSubmitting}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    />
                    <input
                      type="text"
                      aria-label="Target region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      placeholder="Region / State"
                      disabled={isSubmitting}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                </div>

                {/* 4. Target Audience */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className={targetAudience === 'Custom Audience' ? '' : 'sm:col-span-2'}>
                    <label htmlFor="target-audience" className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                      Target Audience
                    </label>
                    <select
                      id="target-audience"
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value as TargetAudience)}
                      disabled={isSubmitting}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                    >
                      {TARGET_AUDIENCES.map((aud) => (
                        <option key={aud} value={aud}>
                          {aud}
                        </option>
                      ))}
                    </select>
                  </div>

                  {targetAudience === 'Custom Audience' && (
                    <div>
                      <label htmlFor="custom-audience" className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5">
                        Describe Audience
                      </label>
                      <input
                        id="custom-audience"
                        type="text"
                        value={customAudience}
                        onChange={(e) => setCustomAudience(e.target.value)}
                        placeholder="e.g. Local bakery owners"
                        disabled={isSubmitting}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-sm focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                      />
                    </div>
                  )}
                </div>

                {submitError && (
                  <div role="alert" className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-300">
                    {submitError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-display font-semibold text-sm tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{isSubmitting ? 'Starting Audit...' : 'START FREE WEBSITE AUDIT'}</span>
                  {!isSubmitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* What We Check */}
        <section id="what-we-check" className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                What Every Audit Covers
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Real data collected directly from your public pages, paired with plain-English explanations and practical steps you can act on right away.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <SearchCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-3" />
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-2">
                  On-Page & Technical SEO
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Inspects titles, meta descriptions, headings, alt text, canonical tags, HTTPS, redirects, robots.txt, sitemap.xml, and sample broken links across up to six pages.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-3" />
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-2">
                  Performance & Content Depth
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Connects to Google PageSpeed Insights for mobile Core Web Vitals (LCP, INP, CLS) and evaluates word depth, readability, and recurring page keywords.
                </p>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <Bot className="w-5 h-5 text-purple-600 dark:text-purple-400 mb-3" />
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white mb-2">
                  AI Search & Action Roadmap
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Checks structured JSON-LD data, llms.txt, and AI bot access, then builds tailored keyword ideas, content outlines, FAQ drafts, and downloadable PDF/CSV reports.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Audits (Local Browser Storage Only) */}
        {history.length > 0 && (
          <section id="recent-audits" className="border-t border-slate-200 dark:border-slate-800">
            <div className="max-w-7xl mx-auto px-6 py-14">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                    Recent Audits on This Device
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Stored locally in your browser — no account required.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenSaved(item.id)}
                          className="font-display font-semibold text-sm text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 truncate block text-left w-full cursor-pointer"
                        >
                          {item.domain}
                        </button>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {item.businessType} · {item.mainGoal}
                        </p>
                      </div>
                      <span className={`font-mono font-semibold text-lg tabular-nums shrink-0 ${getScoreTextClass(item.overallScore)}`}>
                        {item.overallScore}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDateTime(item.crawledAt)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenSaved(item.id)}
                          className="font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Open Report
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSaved(item.id)}
                          aria-label={`Remove saved audit for ${item.domain}`}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>Digital Marketing Audit Tool · Analyze Your Website. Improve Your Visibility. Grow Your Business.</span>
          <span>Reports saved locally in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
