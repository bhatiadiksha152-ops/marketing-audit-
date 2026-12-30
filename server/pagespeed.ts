import type { PageSpeedData } from '../shared/types.ts';

const UNAVAILABLE_MESSAGE = 'Not measured – PageSpeed data unavailable.';

function emptyPageSpeed(message = UNAVAILABLE_MESSAGE): PageSpeedData {
  return {
    available: false,
    message,
    performanceScore: null,
    accessibilityScore: null,
    bestPracticesScore: null,
    seoScore: null,
    lcpMs: null,
    lcpDisplay: null,
    inpMs: null,
    inpDisplay: null,
    cls: null,
    clsDisplay: null,
    fcpMs: null,
    fcpDisplay: null,
    speedIndexMs: null,
    speedIndexDisplay: null,
    strategy: 'mobile',
    fetchedAt: new Date().toISOString(),
  };
}

function toScore(value: unknown): number | null {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value * 100)));
}

function toNum(value: unknown): number | null {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return Number(value.toFixed(2));
}

function toStr(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  return value.trim();
}

export async function fetchPageSpeedInsights(targetUrl: string): Promise<PageSpeedData> {
  const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  endpoint.searchParams.set('url', targetUrl);
  endpoint.searchParams.set('strategy', 'mobile');
  endpoint.searchParams.append('category', 'performance');
  endpoint.searchParams.append('category', 'accessibility');
  endpoint.searchParams.append('category', 'best-practices');
  endpoint.searchParams.append('category', 'seo');

  const apiKey = process.env.PAGESPEED_API_KEY?.trim();
  if (apiKey) {
    endpoint.searchParams.set('key', apiKey);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(endpoint.toString(), {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      return emptyPageSpeed(UNAVAILABLE_MESSAGE);
    }

    const data = (await res.json()) as Record<string, unknown>;
    const lr = (data.lighthouseResult ?? null) as Record<string, unknown> | null;
    if (!lr) {
      return emptyPageSpeed(UNAVAILABLE_MESSAGE);
    }

    const categories = (lr.categories ?? {}) as Record<string, { score?: number } | undefined>;
    const audits = (lr.audits ?? {}) as Record<
      string,
      { numericValue?: number; displayValue?: string } | undefined
    >;
    const loadingExp = (data.loadingExperience ?? {}) as {
      metrics?: Record<string, { percentile?: number } | undefined>;
    };

    const performanceScore = toScore(categories.performance?.score);
    const accessibilityScore = toScore(categories.accessibility?.score);
    const bestPracticesScore = toScore(categories['best-practices']?.score);
    const seoScore = toScore(categories.seo?.score);

    const lcpAudit = audits['largest-contentful-paint'];
    const inpAudit = audits['interaction-to-next-paint'] ?? audits['experimental-interaction-to-next-paint'];
    const clsAudit = audits['cumulative-layout-shift'];
    const fcpAudit = audits['first-contentful-paint'];
    const siAudit = audits['speed-index'];

    // Prefer CrUX field INP when available; otherwise fall back to Lighthouse audit if present
    const cruxInp = loadingExp.metrics?.INTERACTION_TO_NEXT_PAINT?.percentile;
    const inpMs = typeof cruxInp === 'number' ? Math.round(cruxInp) : toNum(inpAudit?.numericValue);
    const inpDisplay =
      typeof cruxInp === 'number' ? `${Math.round(cruxInp)} ms` : toStr(inpAudit?.displayValue);

    const hasAnyScore =
      performanceScore !== null ||
      accessibilityScore !== null ||
      bestPracticesScore !== null ||
      seoScore !== null;

    if (!hasAnyScore) {
      return emptyPageSpeed(UNAVAILABLE_MESSAGE);
    }

    return {
      available: true,
      message: 'Measured via Google PageSpeed Insights (Mobile).',
      performanceScore,
      accessibilityScore,
      bestPracticesScore,
      seoScore,
      lcpMs: toNum(lcpAudit?.numericValue),
      lcpDisplay: toStr(lcpAudit?.displayValue),
      inpMs,
      inpDisplay,
      cls: clsAudit?.numericValue !== undefined ? Number(clsAudit.numericValue.toFixed(3)) : null,
      clsDisplay: toStr(clsAudit?.displayValue),
      fcpMs: toNum(fcpAudit?.numericValue),
      fcpDisplay: toStr(fcpAudit?.displayValue),
      speedIndexMs: toNum(siAudit?.numericValue),
      speedIndexDisplay: toStr(siAudit?.displayValue),
      strategy: 'mobile',
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return emptyPageSpeed(UNAVAILABLE_MESSAGE);
  } finally {
    clearTimeout(timer);
  }
}
