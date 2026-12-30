import * as cheerio from 'cheerio';
import type {
  BrokenLinkItem,
  HeadingSummary,
  KeywordCount,
  PageSeoData,
  TechnicalData,
} from '../shared/types.ts';
import { getHeaderValue, isSafePublicHref, normalizeAndValidateUrl, safeFetch, sanitizeDisplayText } from './security.ts';

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
  'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up',
  'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time',
  'no', 'just', 'him', 'know', 'take', 'into', 'your', 'some', 'could', 'them', 'see', 'other',
  'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'also', 'after', 'use', 'two',
  'how', 'our', 'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these', 'most',
  'us', 'is', 'are', 'was', 'were', 'been', 'has', 'had', 'more', 'very', 'may', 'such', 'here',
  'where', 'why', 'each', 'many', 'both', 'few', 'own', 'same', 'through', 'before', 'between',
  'while', 'under', 'again', 'still', 'those', 'does', 'did', 'done', 'being', 'will', 'shall',
  'must', 'should', 'might', 'need', 'read', 'learn', 'click', 'home', 'page', 'menu', 'next',
  'prev', 'skip', 'content', 'close', 'open', 'copyright', 'rights', 'reserved', 'privacy', 'terms',
  'cookie', 'cookies', 'policy', 'login', 'sign', 'account',
]);

const AI_BOT_NAMES = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'Google-Extended',
  'PerplexityBot',
  'Applebot-Extended',
  'Bytespider',
  'CCBot',
];

const SKIP_PATH_PATTERNS = [
  /\/(login|signin|sign-in|signup|sign-up|logout|register|cart|checkout|account|admin|wp-admin|wp-login|api|cdn-cgi|feed|rss|search|tag|author)\b/i,
  /\.(pdf|jpg|jpeg|png|gif|svg|webp|ico|zip|rar|tar|gz|mp3|mp4|avi|mov|css|js|json|xml|woff|woff2|ttf|eot|csv|doc|docx|xls|xlsx)(\?|$)/i,
];

const PRIORITY_PATH_KEYWORDS = [
  'about', 'service', 'solution', 'product', 'pricing', 'price', 'feature',
  'blog', 'resource', 'guide', 'case-stud', 'portfolio', 'work', 'contact', 'faq', 'course', 'program',
];

function stripWww(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '');
}

function extractTopKeywords(text: string, limit = 15): KeywordCount[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[-']+|[-']+$/g, ''))
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t));

  const totalMeaningful = tokens.filter((t) => !STOP_WORDS.has(t)).length || 1;
  const counts = new Map<string, number>();

  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    if (!STOP_WORDS.has(word)) {
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    if (i < tokens.length - 1) {
      const next = tokens[i + 1];
      if (!STOP_WORDS.has(word) && !STOP_WORDS.has(next) && word !== next) {
        const bigram = `${word} ${next}`;
        counts.set(bigram, (counts.get(bigram) ?? 0) + 1);
      }
    }
  }

  return Array.from(counts.entries())
    .filter(([term, count]) => (term.includes(' ') ? count >= 2 : count >= 2))
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      // Prefer meaningful bigrams on tie
      const aWords = a[0].includes(' ') ? 1 : 0;
      const bWords = b[0].includes(' ') ? 1 : 0;
      return bWords - aWords;
    })
    .slice(0, limit)
    .map(([term, count]) => ({
      term,
      count,
      density: Number(((count / totalMeaningful) * 100).toFixed(2)),
    }));
}

function collectJsonLdTypes(node: unknown, out: Set<string>): void {
  if (!node) return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdTypes(item, out);
    return;
  }
  if (typeof node === 'object') {
    const record = node as Record<string, unknown>;
    const typeVal = record['@type'];
    if (typeof typeVal === 'string') {
      out.add(typeVal);
    } else if (Array.isArray(typeVal)) {
      for (const t of typeVal) {
        if (typeof t === 'string') out.add(t);
      }
    }
    if (record['@graph']) {
      collectJsonLdTypes(record['@graph'], out);
    }
    if (record.mainEntity) {
      collectJsonLdTypes(record.mainEntity, out);
    }
  }
}

export function parseHtmlPage(
  html: string,
  pageUrl: string,
  statusCode: number,
  redirectChain: string[],
  fetchTimeMs: number,
  contentType: string | null
): PageSeoData {
  const $ = cheerio.load(html);
  const parsedUrl = new URL(pageUrl);
  const baseHost = stripWww(parsedUrl.hostname);

  const title = sanitizeDisplayText($('title').first().text(), 300);
  const metaDescription = sanitizeDisplayText($('meta[name="description" i]').first().attr('content') || '', 500);
  const canonicalRaw = $('link[rel="canonical" i]').first().attr('href')?.trim() || '';
  let canonicalUrl: string | null = null;
  if (canonicalRaw) {
    try {
      const resolved = new URL(canonicalRaw, pageUrl).toString();
      if (isSafePublicHref(resolved)) canonicalUrl = resolved;
    } catch {
      canonicalUrl = null;
    }
  }

  const metaRobots = sanitizeDisplayText($('meta[name="robots" i]').first().attr('content') || '', 200) || null;
  const viewport = sanitizeDisplayText($('meta[name="viewport" i]').first().attr('content') || '', 200) || null;
  const language = sanitizeDisplayText($('html').attr('lang') || '', 40) || null;

  const openGraph = {
    title: sanitizeDisplayText($('meta[property="og:title" i]').first().attr('content') || '', 300) || null,
    description: sanitizeDisplayText($('meta[property="og:description" i]').first().attr('content') || '', 500) || null,
    image: (() => {
      const raw = $('meta[property="og:image" i]').first().attr('content')?.trim() || '';
      if (!raw) return null;
      try {
        const resolved = new URL(raw, pageUrl).toString();
        return isSafePublicHref(resolved) ? resolved : null;
      } catch {
        return null;
      }
    })(),
    type: sanitizeDisplayText($('meta[property="og:type" i]').first().attr('content') || '', 80) || null,
    url: sanitizeDisplayText($('meta[property="og:url" i]').first().attr('content') || '', 500) || null,
  };

  // Headings
  const h1s: string[] = [];
  const h2s: string[] = [];
  const h3s: string[] = [];
  const h4s: string[] = [];
  const h5s: string[] = [];
  const h6s: string[] = [];
  const headingOutline: HeadingSummary[] = [];

  $('h1, h2, h3, h4, h5, h6').each((_idx, el) => {
    const tag = (el.tagName || '').toLowerCase();
    const text = sanitizeDisplayText($(el).text(), 220);
    if (!text) return;
    if (tag === 'h1') { h1s.push(text); headingOutline.push({ level: 'H1', text }); }
    else if (tag === 'h2') { h2s.push(text); headingOutline.push({ level: 'H2', text }); }
    else if (tag === 'h3') { h3s.push(text); headingOutline.push({ level: 'H3', text }); }
    else if (tag === 'h4') { h4s.push(text); headingOutline.push({ level: 'H4', text }); }
    else if (tag === 'h5') { h5s.push(text); headingOutline.push({ level: 'H5', text }); }
    else if (tag === 'h6') { h6s.push(text); headingOutline.push({ level: 'H6', text }); }
  });

  // Images
  let imagesTotal = 0;
  let imagesMissingAlt = 0;
  const sampleImagesMissingAlt: string[] = [];
  $('img').each((_idx, el) => {
    imagesTotal += 1;
    const alt = $(el).attr('alt');
    if (alt === undefined || alt.trim().length === 0) {
      imagesMissingAlt += 1;
      if (sampleImagesMissingAlt.length < 8) {
        const src = $(el).attr('src') || $(el).attr('data-src') || '';
        if (src) {
          try {
            const resolved = new URL(src, pageUrl).toString();
            if (isSafePublicHref(resolved)) {
              sampleImagesMissingAlt.push(resolved);
            }
          } catch {
            // Skip malformed src
          }
        }
      }
    }
  });

  // Links
  const internalSet = new Set<string>();
  const externalSet = new Set<string>();

  $('a[href]').each((_idx, el) => {
    const rawHref = ($(el).attr('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || /^(mailto|tel|javascript|data|sms):/i.test(rawHref)) {
      return;
    }
    try {
      const resolved = new URL(rawHref, pageUrl);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
      resolved.hash = '';
      const resolvedHost = stripWww(resolved.hostname);
      if (resolvedHost === baseHost) {
        internalSet.add(resolved.toString());
      } else {
        externalSet.add(resolved.toString());
      }
    } catch {
      // Ignore invalid href
    }
  });

  // JSON-LD structured data
  const jsonLdScripts = $('script[type="application/ld+json" i]');
  const jsonLdTypes = new Set<string>();
  let jsonLdCount = 0;
  jsonLdScripts.each((_idx, el) => {
    const raw = $(el).html() || '';
    if (!raw.trim()) return;
    jsonLdCount += 1;
    try {
      const parsed = JSON.parse(raw);
      collectJsonLdTypes(parsed, jsonLdTypes);
    } catch {
      jsonLdTypes.add('Invalid JSON-LD');
    }
  });

  const typeList = Array.from(jsonLdTypes);
  const lowerTypes = typeList.map((t) => t.toLowerCase());

  // Body text for word count & keyword analysis (clone to avoid mutating)
  const bodyClone = $('body').clone();
  bodyClone.find('script, style, noscript, svg, template, iframe').remove();
  const bodyText = bodyClone.text().replace(/\s+/g, ' ').trim();
  const words = bodyText ? bodyText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.round(wordCount / 220));
  const topKeywords = extractTopKeywords(bodyText, 15);

  return {
    url: pageUrl,
    path: parsedUrl.pathname + (parsedUrl.search || ''),
    statusCode,
    redirectChain,
    title,
    titleLength: title.length,
    metaDescription,
    metaDescriptionLength: metaDescription.length,
    h1s: h1s.slice(0, 10),
    h2s: h2s.slice(0, 20),
    h3s: h3s.slice(0, 25),
    h4s: h4s.slice(0, 15),
    h5s: h5s.slice(0, 10),
    h6s: h6s.slice(0, 10),
    headingOutline: headingOutline.slice(0, 40),
    wordCount,
    readingTimeMinutes,
    topKeywords,
    imagesTotal,
    imagesMissingAlt,
    sampleImagesMissingAlt,
    internalLinksCount: internalSet.size,
    externalLinksCount: externalSet.size,
    internalLinks: Array.from(internalSet).slice(0, 60),
    externalLinks: Array.from(externalSet).slice(0, 40),
    canonicalUrl,
    metaRobots,
    viewport,
    language,
    openGraph,
    jsonLdCount,
    jsonLdTypes: typeList,
    hasFaqSchema: lowerTypes.some((t) => t.includes('faqpage')),
    hasOrgSchema: lowerTypes.some((t) => t === 'organization' || t.includes('corporation')),
    hasBreadcrumbSchema: lowerTypes.some((t) => t.includes('breadcrumblist')),
    hasArticleSchema: lowerTypes.some((t) => t.includes('article') || t.includes('blogposting')),
    hasProductSchema: lowerTypes.some((t) => t.includes('product')),
    hasLocalBusinessSchema: lowerTypes.some((t) => t.includes('localbusiness')),
    fetchTimeMs,
    contentType,
  };
}

function selectRelevantInternalUrls(homepage: PageSeoData, maxPages = 5): string[] {
  const homeUrl = new URL(homepage.url);
  const homeNormalized = `${homeUrl.origin}${homeUrl.pathname.replace(/\/$/, '')}`;

  const candidates = new Map<string, number>();

  for (const link of homepage.internalLinks) {
    try {
      const parsed = new URL(link);
      const norm = `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}`;
      if (norm === homeNormalized) continue;
      if (parsed.pathname === '/' || parsed.pathname === '') continue;
      if (SKIP_PATH_PATTERNS.some((re) => re.test(parsed.pathname))) continue;
      if (parsed.search.length > 40) continue;

      const lowerPath = parsed.pathname.toLowerCase();
      let score = 0;
      const depth = parsed.pathname.split('/').filter(Boolean).length;
      if (depth === 1) score += 20;
      else if (depth === 2) score += 10;
      else score -= depth * 2;

      for (const kw of PRIORITY_PATH_KEYWORDS) {
        if (lowerPath.includes(kw)) {
          score += 15;
          break;
        }
      }

      if (!candidates.has(norm) || (candidates.get(norm) ?? -100) < score) {
        candidates.set(norm, score);
      }
    } catch {
      // Skip invalid URL
    }
  }

  return Array.from(candidates.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxPages)
    .map(([u]) => u);
}

function parseRobotsTxt(body: string): { allowsCrawl: boolean; sitemapRefs: string[]; blockedAiBots: string[] } {
  const lines = body.split(/\r?\n/).map((l) => l.replace(/#.*$/, '').trim());
  let currentAgents: string[] = [];
  let allowsCrawl = true;
  const sitemapRefs: string[] = [];
  const blockedAiBots = new Set<string>();

  for (const line of lines) {
    if (!line) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const directive = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (directive === 'user-agent') {
      currentAgents = [value.toLowerCase()];
    } else if (directive === 'sitemap' && value) {
      if (isSafePublicHref(value)) sitemapRefs.push(value);
    } else if (directive === 'disallow' && (value === '/' || value === '/*')) {
      for (const agent of currentAgents) {
        if (agent === '*') allowsCrawl = false;
        for (const bot of AI_BOT_NAMES) {
          if (agent === bot.toLowerCase()) {
            blockedAiBots.add(bot);
          }
        }
      }
    }
  }

  return {
    allowsCrawl,
    sitemapRefs: Array.from(new Set(sitemapRefs)).slice(0, 5),
    blockedAiBots: Array.from(blockedAiBots),
  };
}

export async function crawlHomepage(inputUrl: string): Promise<{
  homepage: PageSeoData;
  rawHeaders: Record<string, string | string[] | undefined>;
  origin: string;
}> {
  const normalized = normalizeAndValidateUrl(inputUrl);
  const res = await safeFetch(normalized.toString(), {
    method: 'GET',
    timeoutMs: 12000,
    maxBytes: 2_500_000,
    maxRedirects: 5,
  });

  if (res.statusCode >= 400) {
    throw new Error(`The website returned HTTP status ${res.statusCode} and could not be audited.`);
  }

  const contentType = getHeaderValue(res.headers, 'content-type');
  if (contentType && !/text\/html|application\/xhtml\+xml/i.test(contentType)) {
    throw new Error('The URL did not return an HTML webpage.');
  }

  const homepage = parseHtmlPage(
    res.body,
    res.finalUrl,
    res.statusCode,
    res.redirectChain,
    res.fetchTimeMs,
    contentType
  );
  const origin = new URL(res.finalUrl).origin;

  return { homepage, rawHeaders: res.headers, origin };
}

export async function crawlInternalPages(homepage: PageSeoData, maxPages = 5): Promise<PageSeoData[]> {
  const targets = selectRelevantInternalUrls(homepage, maxPages);
  if (targets.length === 0) return [];

  const results = await Promise.allSettled(
    targets.map(async (url) => {
      const res = await safeFetch(url, {
        method: 'GET',
        timeoutMs: 9000,
        maxBytes: 2_000_000,
        maxRedirects: 4,
      });
      const contentType = getHeaderValue(res.headers, 'content-type');
      if (contentType && !/text\/html|application\/xhtml\+xml/i.test(contentType)) {
        return null;
      }
      return parseHtmlPage(
        res.body,
        res.finalUrl,
        res.statusCode,
        res.redirectChain,
        res.fetchTimeMs,
        contentType
      );
    })
  );

  const pages: PageSeoData[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) {
      pages.push(r.value);
    }
  }
  return pages;
}

export async function collectTechnicalSignals(
  homepage: PageSeoData,
  pages: PageSeoData[],
  origin: string,
  homepageHeaders: Record<string, string | string[] | undefined>
): Promise<TechnicalData> {
  const robotsUrl = `${origin}/robots.txt`;
  const defaultSitemapUrl = `${origin}/sitemap.xml`;
  const llmsUrl = `${origin}/llms.txt`;

  const [robotsResult, llmsResult] = await Promise.allSettled([
    safeFetch(robotsUrl, { method: 'GET', timeoutMs: 7000, maxBytes: 256_000, maxRedirects: 3, accept: 'text/plain,*/*' }),
    safeFetch(llmsUrl, { method: 'GET', timeoutMs: 7000, maxBytes: 256_000, maxRedirects: 3, accept: 'text/plain,text/markdown,*/*' }),
  ]);

  let robotsTxt: TechnicalData['robotsTxt'] = {
    exists: false,
    url: robotsUrl,
    allowsCrawl: true,
    sitemapRefs: [],
    blockedAiBots: [],
    snippet: '',
  };

  if (robotsResult.status === 'fulfilled' && robotsResult.value.statusCode >= 200 && robotsResult.value.statusCode < 300) {
    const body = robotsResult.value.body.trim();
    const ct = getHeaderValue(robotsResult.value.headers, 'content-type') || '';
    if (body && !/text\/html/i.test(ct)) {
      const parsed = parseRobotsTxt(body);
      robotsTxt = {
        exists: true,
        url: robotsResult.value.finalUrl,
        allowsCrawl: parsed.allowsCrawl,
        sitemapRefs: parsed.sitemapRefs,
        blockedAiBots: parsed.blockedAiBots,
        snippet: body.slice(0, 1200),
      };
    }
  }

  let llmsTxt: TechnicalData['llmsTxt'] = {
    exists: false,
    url: llmsUrl,
    snippet: '',
  };

  if (llmsResult.status === 'fulfilled' && llmsResult.value.statusCode >= 200 && llmsResult.value.statusCode < 300) {
    const body = llmsResult.value.body.trim();
    const ct = getHeaderValue(llmsResult.value.headers, 'content-type') || '';
    if (body && !/text\/html/i.test(ct) && body.length > 15) {
      llmsTxt = {
        exists: true,
        url: llmsResult.value.finalUrl,
        snippet: body.slice(0, 1200),
      };
    }
  }

  // Check sitemap (prefer robots.txt reference if available)
  const sitemapCandidate = robotsTxt.sitemapRefs[0] || defaultSitemapUrl;
  let sitemapXml: TechnicalData['sitemapXml'] = {
    exists: false,
    url: sitemapCandidate,
    urlCount: 0,
  };

  try {
    const sRes = await safeFetch(sitemapCandidate, {
      method: 'GET',
      timeoutMs: 8000,
      maxBytes: 1_000_000,
      maxRedirects: 3,
      accept: 'application/xml,text/xml,*/*',
    });
    if (sRes.statusCode >= 200 && sRes.statusCode < 300 && /<(urlset|sitemapindex)\b/i.test(sRes.body)) {
      const locMatches = sRes.body.match(/<loc>/gi);
      sitemapXml = {
        exists: true,
        url: sRes.finalUrl,
        urlCount: locMatches ? locMatches.length : 0,
      };
    }
  } catch {
    // Non-fatal: sitemap unavailable
  }

  // Safely verify a sample of up to 8 unique links from homepage
  const linksToCheck: Array<{ url: string; sourcePage: string }> = [];
  const seen = new Set<string>();
  const alreadyCrawled = new Set(pages.map((p) => p.url));

  for (const link of homepage.internalLinks) {
    if (linksToCheck.length >= 6) break;
    if (seen.has(link) || alreadyCrawled.has(link)) continue;
    if (SKIP_PATH_PATTERNS.some((re) => re.test(link))) continue;
    seen.add(link);
    linksToCheck.push({ url: link, sourcePage: homepage.url });
  }
  for (const link of homepage.externalLinks) {
    if (linksToCheck.length >= 8) break;
    if (seen.has(link)) continue;
    seen.add(link);
    linksToCheck.push({ url: link, sourcePage: homepage.url });
  }

  const broken: BrokenLinkItem[] = [];
  await Promise.allSettled(
    linksToCheck.map(async ({ url, sourcePage }) => {
      try {
        let res = await safeFetch(url, { method: 'HEAD', timeoutMs: 5000, maxBytes: 1024, maxRedirects: 3 });
        // Some servers reject HEAD with 403/405/501; fall back to small GET check
        if (res.statusCode === 405 || res.statusCode === 501) {
          res = await safeFetch(url, { method: 'GET', timeoutMs: 5000, maxBytes: 64_000, maxRedirects: 3 });
        }
        if (res.statusCode === 404 || res.statusCode === 410 || res.statusCode >= 500) {
          broken.push({
            url,
            sourcePage,
            statusCode: res.statusCode,
            reason: `Returned HTTP ${res.statusCode}`,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Request failed';
        // Only flag clear network failures, not private-IP blocks
        if (!/private|restricted/i.test(msg)) {
          broken.push({
            url,
            sourcePage,
            statusCode: null,
            reason: msg,
          });
        }
      }
    })
  );

  // Indexability analysis
  const robotsHeader = (getHeaderValue(homepageHeaders, 'x-robots-tag') || '').toLowerCase();
  const metaRobots = (homepage.metaRobots || '').toLowerCase();
  const combinedRobots = `${metaRobots} ${robotsHeader}`;
  const hasNoIndex = /\bnoindex\b/.test(combinedRobots);
  const hasNoFollow = /\bnofollow\b/.test(combinedRobots);
  const hasCanonical = Boolean(homepage.canonicalUrl);
  const normalizeCmp = (u: string) => u.replace(/\/$/, '').toLowerCase();
  const canonicalMatchesFinal = hasCanonical
    ? normalizeCmp(homepage.canonicalUrl!) === normalizeCmp(homepage.url)
    : false;

  const notes: string[] = [];
  if (hasNoIndex) notes.push('Homepage contains a noindex directive, which prevents search engines from listing it.');
  if (!robotsTxt.allowsCrawl) notes.push('robots.txt disallows crawling for general bots (User-agent: *).');
  if (!hasCanonical) notes.push('Homepage is missing a canonical URL tag.');
  else if (!canonicalMatchesFinal) notes.push('Canonical URL points to a different address than the loaded page.');
  if (!sitemapXml.exists) notes.push('No XML sitemap was detected at the standard location.');
  if (notes.length === 0) notes.push('Search engines can crawl and index the homepage without detected blockers.');

  const httpsEnabled = homepage.url.startsWith('https://');
  const mobileViewportConfigured = Boolean(homepage.viewport && /width\s*=\s*device-width/i.test(homepage.viewport));

  return {
    httpsEnabled,
    finalUrl: homepage.url,
    httpStatus: homepage.statusCode,
    redirectCount: homepage.redirectChain.length,
    redirectChain: homepage.redirectChain,
    robotsTxt,
    sitemapXml,
    llmsTxt,
    mobileViewportConfigured,
    indexabilitySignals: {
      indexable: !hasNoIndex && robotsTxt.allowsCrawl && homepage.statusCode === 200,
      hasNoIndex,
      hasNoFollow,
      hasCanonical,
      canonicalMatchesFinal,
      notes,
    },
    brokenLinks: {
      checkedCount: linksToCheck.length,
      broken,
    },
    securityHeaders: {
      hsts: Boolean(getHeaderValue(homepageHeaders, 'strict-transport-security')),
      csp: Boolean(getHeaderValue(homepageHeaders, 'content-security-policy')),
      xContentTypeOptions: Boolean(getHeaderValue(homepageHeaders, 'x-content-type-options')),
      xFrameOptions: Boolean(getHeaderValue(homepageHeaders, 'x-frame-options')),
      referrerPolicy: Boolean(getHeaderValue(homepageHeaders, 'referrer-policy')),
    },
  };
}

export function aggregateKeywords(pages: PageSeoData[], limit = 20): KeywordCount[] {
  const counts = new Map<string, number>();
  let totalWords = 0;

  for (const page of pages) {
    totalWords += page.wordCount || 0;
    for (const kw of page.topKeywords) {
      counts.set(kw.term, (counts.get(kw.term) ?? 0) + kw.count);
    }
  }

  const denom = totalWords > 0 ? totalWords : 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term, count]) => ({
      term,
      count,
      density: Number(((count / denom) * 100).toFixed(2)),
    }));
}
