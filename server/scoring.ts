import type {
  AuditIssue,
  AuditScores,
  PageSeoData,
  PageSpeedData,
  TechnicalData,
} from '../shared/types.ts';

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function calculateScoresAndIssues(
  pages: PageSeoData[],
  technical: TechnicalData,
  pageSpeed: PageSpeedData
): { scores: AuditScores; issues: AuditIssue[] } {
  const homepage = pages[0];
  const issues: AuditIssue[] = [];
  let issueIdx = 1;

  const pushIssue = (item: Omit<AuditIssue, 'id'>) => {
    issues.push({ id: `issue-${issueIdx++}`, ...item });
  };

  // --- 1. On-Page SEO Score (0-100) ---
  let onPage = 100;

  const missingTitlePages = pages.filter((p) => !p.title).map((p) => p.path || '/');
  const shortOrLongTitlePages = pages
    .filter((p) => p.title && (p.titleLength < 30 || p.titleLength > 65))
    .map((p) => p.path || '/');

  if (missingTitlePages.length > 0) {
    onPage -= Math.min(25, missingTitlePages.length * 12);
    pushIssue({
      category: 'On-Page SEO',
      severity: 'critical',
      title: 'Missing page titles',
      explanation: 'Some pages do not have a title tag. Search engines use titles as the main clickable headline in results.',
      solution: 'Write a unique, clear title between 30 and 60 characters for every page describing what the page offers.',
      affectedPages: missingTitlePages,
      impact: 'High',
      effort: 'Easy',
    });
  } else if (shortOrLongTitlePages.length > 0) {
    onPage -= Math.min(10, shortOrLongTitlePages.length * 3);
    pushIssue({
      category: 'On-Page SEO',
      severity: 'warning',
      title: 'Page titles outside ideal length',
      explanation: 'Titles shorter than 30 characters miss keyword context, while titles over 65 characters may get cut off in Google results.',
      solution: 'Adjust these titles so they sit between 40 and 60 characters and put the main topic near the start.',
      affectedPages: shortOrLongTitlePages,
      impact: 'Medium',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'On-Page SEO',
      severity: 'passed',
      title: 'Page titles are present and well-sized',
      explanation: 'Every audited page has a title tag within the recommended length range.',
      solution: 'Keep titles unique as you add new pages.',
      affectedPages: [],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  // Meta descriptions
  const missingMetaPages = pages.filter((p) => !p.metaDescription).map((p) => p.path || '/');
  const suboptimalMetaPages = pages
    .filter((p) => p.metaDescription && (p.metaDescriptionLength < 70 || p.metaDescriptionLength > 165))
    .map((p) => p.path || '/');

  if (missingMetaPages.length > 0) {
    onPage -= Math.min(18, missingMetaPages.length * 6);
    pushIssue({
      category: 'On-Page SEO',
      severity: missingMetaPages.includes(homepage.path || '/') ? 'critical' : 'warning',
      title: 'Missing meta descriptions',
      explanation: 'Without a meta description, search engines pick random page text as the preview snippet, which can lower clicks.',
      solution: 'Add a compelling 120–155 character summary explaining the benefit of visiting each page.',
      affectedPages: missingMetaPages,
      impact: 'High',
      effort: 'Easy',
    });
  } else if (suboptimalMetaPages.length > 0) {
    onPage -= Math.min(8, suboptimalMetaPages.length * 2);
    pushIssue({
      category: 'On-Page SEO',
      severity: 'warning',
      title: 'Meta descriptions could be tightened',
      explanation: 'Descriptions shorter than 70 characters feel incomplete, and ones over 165 characters are often truncated.',
      solution: 'Aim for 120–155 characters with a clear benefit and call to action.',
      affectedPages: suboptimalMetaPages,
      impact: 'Low',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'On-Page SEO',
      severity: 'passed',
      title: 'Meta descriptions are well-optimized',
      explanation: 'All audited pages include clear meta descriptions within a healthy length range.',
      solution: 'Review click-through rates periodically to sharpen messaging.',
      affectedPages: [],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  // H1 tags
  const missingH1Pages = pages.filter((p) => p.h1s.length === 0).map((p) => p.path || '/');
  const multipleH1Pages = pages.filter((p) => p.h1s.length > 1).map((p) => p.path || '/');

  if (missingH1Pages.length > 0) {
    onPage -= Math.min(18, missingH1Pages.length * 6);
    pushIssue({
      category: 'On-Page SEO',
      severity: 'critical',
      title: 'Pages missing a main H1 heading',
      explanation: 'The H1 heading tells visitors and search engines the single main topic of a page.',
      solution: 'Add one descriptive H1 heading near the top of each listed page.',
      affectedPages: missingH1Pages,
      impact: 'High',
      effort: 'Easy',
    });
  } else if (multipleH1Pages.length > 0) {
    onPage -= Math.min(8, multipleH1Pages.length * 2);
    pushIssue({
      category: 'On-Page SEO',
      severity: 'warning',
      title: 'Multiple H1 headings detected',
      explanation: 'Using more than one H1 can blur which headline represents the main focus of the page.',
      solution: 'Keep a single H1 for the primary headline and change secondary titles to H2.',
      affectedPages: multipleH1Pages,
      impact: 'Low',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'On-Page SEO',
      severity: 'passed',
      title: 'Clean H1 heading usage',
      explanation: 'Each audited page uses exactly one primary H1 heading.',
      solution: 'No change needed. Continue matching H1s closely to visitor search intent.',
      affectedPages: [],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  // Duplicate titles
  const titleCounts = new Map<string, string[]>();
  for (const p of pages) {
    if (!p.title) continue;
    const key = p.title.toLowerCase();
    titleCounts.set(key, [...(titleCounts.get(key) ?? []), p.path || '/']);
  }
  const dupTitlePages = Array.from(titleCounts.values())
    .filter((list) => list.length > 1)
    .flat();
  if (dupTitlePages.length > 0) {
    onPage -= 10;
    pushIssue({
      category: 'On-Page SEO',
      severity: 'warning',
      title: 'Duplicate page titles found',
      explanation: 'Pages sharing the exact same title compete against each other in search results.',
      solution: 'Give each page a distinct title reflecting its specific topic or offer.',
      affectedPages: dupTitlePages,
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  // Image alt text
  const totalImages = pages.reduce((sum, p) => sum + p.imagesTotal, 0);
  const missingAltTotal = pages.reduce((sum, p) => sum + p.imagesMissingAlt, 0);
  const pagesWithMissingAlt = pages.filter((p) => p.imagesMissingAlt > 0).map((p) => p.path || '/');
  if (totalImages > 0 && missingAltTotal > 0) {
    const ratio = missingAltTotal / totalImages;
    onPage -= Math.min(15, Math.round(ratio * 18));
    pushIssue({
      category: 'On-Page SEO',
      severity: ratio > 0.4 ? 'warning' : 'info',
      title: `${missingAltTotal} image${missingAltTotal === 1 ? '' : 's'} missing alt text`,
      explanation: 'Alt text describes images for screen-reader users and helps search engines understand visual content.',
      solution: 'Add short, natural descriptions to meaningful images. Leave decorative icons with empty alt="".',
      affectedPages: pagesWithMissingAlt,
      impact: 'Medium',
      effort: 'Easy',
    });
  } else if (totalImages > 0) {
    pushIssue({
      category: 'On-Page SEO',
      severity: 'passed',
      title: 'All checked images include alt text',
      explanation: `All ${totalImages} images found across the audited pages have descriptive alt attributes.`,
      solution: 'Keep adding concise alt text when publishing new media.',
      affectedPages: [],
      impact: 'Low',
      effort: 'Easy',
    });
  }

  // Open Graph tags
  if (!homepage.openGraph.title || !homepage.openGraph.description || !homepage.openGraph.image) {
    onPage -= 7;
    pushIssue({
      category: 'On-Page SEO',
      severity: 'warning',
      title: 'Incomplete social sharing tags (Open Graph)',
      explanation: 'When people share your link on LinkedIn, Facebook, or WhatsApp, Open Graph tags control the preview title, summary, and image.',
      solution: 'Add og:title, og:description, and a high-resolution og:image (1200x630 px) to your page header.',
      affectedPages: [homepage.path || '/'],
      impact: 'Low',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'On-Page SEO',
      severity: 'passed',
      title: 'Open Graph social tags configured',
      explanation: 'Your homepage includes a title, description, and preview image for social sharing.',
      solution: 'Verify key landing pages also define custom preview images.',
      affectedPages: [],
      impact: 'Low',
      effort: 'Easy',
    });
  }

  // --- 2. Technical SEO Score (0-100) ---
  let tech = 100;

  if (!technical.httpsEnabled) {
    tech -= 28;
    pushIssue({
      category: 'Technical SEO',
      severity: 'critical',
      title: 'Website is not served over HTTPS',
      explanation: 'Browsers warn visitors that non-HTTPS websites are insecure, which reduces trust and hurts search rankings.',
      solution: 'Install an SSL certificate (free through Let’s Encrypt or your hosting provider) and redirect HTTP to HTTPS.',
      affectedPages: [homepage.path || '/'],
      impact: 'High',
      effort: 'Moderate',
    });
  } else {
    pushIssue({
      category: 'Technical SEO',
      severity: 'passed',
      title: 'HTTPS encryption is active',
      explanation: 'Your website loads over a secure HTTPS connection.',
      solution: 'Ensure SSL certificates renew automatically.',
      affectedPages: [],
      impact: 'High',
      effort: 'Easy',
    });
  }

  if (technical.indexabilitySignals.hasNoIndex) {
    tech -= 30;
    pushIssue({
      category: 'Technical SEO',
      severity: 'critical',
      title: 'Homepage is blocked from indexing (noindex)',
      explanation: 'A noindex directive instructs Google and other search engines not to show your homepage in search results.',
      solution: 'Remove the noindex tag from your HTML or HTTP headers unless this site is intentionally private.',
      affectedPages: [homepage.path || '/'],
      impact: 'High',
      effort: 'Easy',
    });
  }

  if (!technical.robotsTxt.exists) {
    tech -= 8;
    pushIssue({
      category: 'Technical SEO',
      severity: 'warning',
      title: 'Missing robots.txt file',
      explanation: 'A robots.txt file guides search engine crawlers on what to access and where your sitemap lives.',
      solution: 'Publish a simple /robots.txt file allowing public pages and pointing to your sitemap URL.',
      affectedPages: ['/robots.txt'],
      impact: 'Medium',
      effort: 'Easy',
    });
  } else if (!technical.robotsTxt.allowsCrawl) {
    tech -= 25;
    pushIssue({
      category: 'Technical SEO',
      severity: 'critical',
      title: 'robots.txt blocks search crawlers',
      explanation: 'Your robots.txt file contains a blanket Disallow: / rule that stops search engines from reading your website.',
      solution: 'Update robots.txt so public pages can be crawled normally.',
      affectedPages: ['/robots.txt'],
      impact: 'High',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'Technical SEO',
      severity: 'passed',
      title: 'robots.txt is present and allows crawling',
      explanation: 'Search engine crawlers can access your public pages.',
      solution: 'Include your sitemap link inside robots.txt if not already listed.',
      affectedPages: [],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  if (!technical.sitemapXml.exists) {
    tech -= 10;
    pushIssue({
      category: 'Technical SEO',
      severity: 'warning',
      title: 'No XML sitemap detected',
      explanation: 'An XML sitemap helps search engines discover and revisit all important pages quickly.',
      solution: 'Generate a sitemap.xml file and submit it in Google Search Console.',
      affectedPages: ['/sitemap.xml'],
      impact: 'Medium',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'Technical SEO',
      severity: 'passed',
      title: `XML sitemap found (${technical.sitemapXml.urlCount} URLs)`,
      explanation: 'Your website provides an accessible XML sitemap for search engines.',
      solution: 'Keep your sitemap updated automatically when pages are added or removed.',
      affectedPages: [],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  if (!technical.mobileViewportConfigured) {
    tech -= 16;
    pushIssue({
      category: 'Technical SEO',
      severity: 'critical',
      title: 'Missing mobile viewport tag',
      explanation: 'Without a responsive viewport tag, mobile devices may shrink your website into tiny, hard-to-read text.',
      solution: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> inside the <head> section.',
      affectedPages: [homepage.path || '/'],
      impact: 'High',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'Technical SEO',
      severity: 'passed',
      title: 'Mobile viewport is configured',
      explanation: 'The page includes a responsive viewport declaration for phones and tablets.',
      solution: 'Test interactive buttons on smaller phone screens to ensure comfortable tap spacing.',
      affectedPages: [],
      impact: 'High',
      effort: 'Easy',
    });
  }

  if (!technical.indexabilitySignals.hasCanonical) {
    tech -= 7;
    pushIssue({
      category: 'Technical SEO',
      severity: 'warning',
      title: 'Missing canonical URL on homepage',
      explanation: 'Canonical tags prevent duplicate URL issues (like www vs non-www or tracking parameters) from splitting your rankings.',
      solution: 'Add a self-referencing <link rel="canonical" href="..."> tag on each page.',
      affectedPages: [homepage.path || '/'],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  if (technical.redirectCount > 2) {
    tech -= 8;
    pushIssue({
      category: 'Technical SEO',
      severity: 'warning',
      title: `Long redirect chain (${technical.redirectCount} redirects)`,
      explanation: 'Multiple redirects slow down page loading before the browser even starts rendering content.',
      solution: 'Point visitors and internal links directly to the final destination URL.',
      affectedPages: technical.redirectChain,
      impact: 'Medium',
      effort: 'Moderate',
    });
  }

  if (technical.brokenLinks.broken.length > 0) {
    tech -= Math.min(18, technical.brokenLinks.broken.length * 6);
    pushIssue({
      category: 'Technical SEO',
      severity: 'warning',
      title: `${technical.brokenLinks.broken.length} broken link${technical.brokenLinks.broken.length === 1 ? '' : 's'} detected`,
      explanation: 'Broken links frustrate visitors and waste search engine crawl attention.',
      solution: 'Replace or remove the broken destination URLs listed in the Technical SEO tab.',
      affectedPages: technical.brokenLinks.broken.map((b) => b.url),
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  const securityHeaderCount = Object.values(technical.securityHeaders).filter(Boolean).length;
  if (securityHeaderCount < 2) {
    tech -= 6;
    pushIssue({
      category: 'Technical SEO',
      severity: 'info',
      title: 'Basic HTTP security headers missing',
      explanation: 'Headers like Strict-Transport-Security and X-Content-Type-Options add lightweight protection and visitor trust.',
      solution: 'Ask your host or developer to enable standard security headers at the server or CDN level.',
      affectedPages: [homepage.path || '/'],
      impact: 'Low',
      effort: 'Moderate',
    });
  }

  // --- 3. Content Quality Score (0-100) ---
  let content = 100;
  const avgWords = pages.reduce((sum, p) => sum + p.wordCount, 0) / Math.max(1, pages.length);
  const thinPages = pages.filter((p) => p.wordCount < 250).map((p) => p.path || '/');
  const pagesWithoutH2 = pages.filter((p) => p.h2s.length === 0).map((p) => p.path || '/');
  const avgInternalLinks = pages.reduce((sum, p) => sum + p.internalLinksCount, 0) / Math.max(1, pages.length);

  if (avgWords < 180) {
    content -= 30;
    pushIssue({
      category: 'Content',
      severity: 'critical',
      title: 'Very thin website copy',
      explanation: `Audited pages average only ${Math.round(avgWords)} words, which may not answer customer questions thoroughly enough to rank.`,
      solution: 'Expand key pages to clearly explain who you help, what makes you different, pricing or process steps, and common FAQs.',
      affectedPages: thinPages,
      impact: 'High',
      effort: 'Moderate',
    });
  } else if (avgWords < 400) {
    content -= 14;
    pushIssue({
      category: 'Content',
      severity: 'warning',
      title: 'Moderate content depth opportunity',
      explanation: `Pages average ${Math.round(avgWords)} words. Adding clear supporting sections helps search engines match more queries.`,
      solution: 'Add concise benefit blocks, proof points, case examples, and answered questions to core landing pages.',
      affectedPages: thinPages,
      impact: 'Medium',
      effort: 'Moderate',
    });
  } else {
    pushIssue({
      category: 'Content',
      severity: 'passed',
      title: `Healthy content depth (${Math.round(avgWords)} avg words/page)`,
      explanation: 'Your audited pages carry meaningful text that helps both readers and search engines understand your offer.',
      solution: 'Keep paragraphs scannable with short sentences and subheadings.',
      affectedPages: [],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  if (pagesWithoutH2.length > 0) {
    content -= Math.min(18, pagesWithoutH2.length * 5);
    pushIssue({
      category: 'Content',
      severity: 'warning',
      title: 'Pages lacking H2 subheadings',
      explanation: 'Subheadings break text into scannable sections so busy readers stay engaged longer.',
      solution: 'Add clear H2 headings before each major topic section.',
      affectedPages: pagesWithoutH2,
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  if (avgInternalLinks < 3) {
    content -= 12;
    pushIssue({
      category: 'Content',
      severity: 'warning',
      title: 'Low internal linking between pages',
      explanation: 'Internal links guide visitors to your most important pages and help search engines understand page hierarchy.',
      solution: 'Link naturally from your homepage and guides to key service, pricing, and contact pages.',
      affectedPages: pages.filter((p) => p.internalLinksCount < 3).map((p) => p.path || '/'),
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  if (!homepage.language) {
    content -= 5;
    pushIssue({
      category: 'Content',
      severity: 'info',
      title: 'HTML language attribute not declared',
      explanation: 'Specifying lang="en" (or your site language) helps screen readers and search engines match the right audience.',
      solution: 'Add a lang attribute to the opening <html> tag.',
      affectedPages: [homepage.path || '/'],
      impact: 'Low',
      effort: 'Easy',
    });
  }

  // --- 4. Performance Score (real PageSpeed only — null if unavailable!) ---
  const performance: number | null = pageSpeed.available ? pageSpeed.performanceScore : null;
  if (pageSpeed.available && performance !== null) {
    if (performance < 50) {
      pushIssue({
        category: 'Performance',
        severity: 'critical',
        title: `Slow mobile performance score (${performance}/100)`,
        explanation: 'Slow-loading pages cause visitors to leave early, especially on mobile connections.',
        solution: 'Compress large images (use WebP/AVIF), defer unused JavaScript, and enable browser caching.',
        affectedPages: [homepage.path || '/'],
        impact: 'High',
        effort: 'Moderate',
      });
    } else if (performance < 90) {
      pushIssue({
        category: 'Performance',
        severity: 'warning',
        title: `Mobile performance can be improved (${performance}/100)`,
        explanation: 'Your site loads reasonably well but still has room to feel snappier on mobile phones.',
        solution: 'Optimize your largest hero image, trim heavy scripts, and preload key web fonts.',
        affectedPages: [homepage.path || '/'],
        impact: 'Medium',
        effort: 'Moderate',
      });
    } else {
      pushIssue({
        category: 'Performance',
        severity: 'passed',
        title: `Strong mobile performance (${performance}/100)`,
        explanation: 'Google PageSpeed Insights reports fast mobile loading characteristics.',
        solution: 'Keep monitoring speed whenever adding new plugins, scripts, or high-res media.',
        affectedPages: [],
        impact: 'High',
        effort: 'Easy',
      });
    }
  } else {
    pushIssue({
      category: 'Performance',
      severity: 'info',
      title: 'PageSpeed data unavailable',
      explanation: 'Not measured – PageSpeed data unavailable. Live mobile Core Web Vitals could not be fetched during this run.',
      solution: 'Retry the audit later or run a direct check on pagespeed.web.dev.',
      affectedPages: [homepage.path || '/'],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  // --- 5. AI Search Visibility Score (0-100) ---
  let aiVis = 30; // Baseline for publicly accessible HTML site
  const anySchema = pages.some((p) => p.jsonLdCount > 0 && !p.jsonLdTypes.includes('Invalid JSON-LD'));
  const hasOrg = pages.some((p) => p.hasOrgSchema || p.hasLocalBusinessSchema);
  const hasFaq = pages.some((p) => p.hasFaqSchema);
  const hasBreadcrumb = pages.some((p) => p.hasBreadcrumbSchema);
  const hasArticleOrProduct = pages.some((p) => p.hasArticleSchema || p.hasProductSchema);

  if (technical.httpsEnabled && technical.indexabilitySignals.indexable) aiVis += 12;
  if (anySchema) {
    aiVis += 16;
    pushIssue({
      category: 'AI Search',
      severity: 'passed',
      title: 'Structured data (JSON-LD) detected',
      explanation: 'Schema markup makes it much easier for search engines and AI assistants to verify facts about your business.',
      solution: 'Keep structured data accurate and aligned with visible page content.',
      affectedPages: [],
      impact: 'High',
      effort: 'Moderate',
    });
  } else {
    pushIssue({
      category: 'AI Search',
      severity: 'warning',
      title: 'Missing structured data (JSON-LD schema)',
      explanation: 'Without schema markup, AI search tools must guess your business name, offerings, location, and FAQs.',
      solution: 'Add Organization (or LocalBusiness) JSON-LD schema to your homepage and FAQPage schema to key Q&A sections.',
      affectedPages: [homepage.path || '/'],
      impact: 'High',
      effort: 'Moderate',
    });
  }
  if (hasOrg) aiVis += 8;
  if (hasFaq) aiVis += 8;
  if (hasBreadcrumb || hasArticleOrProduct) aiVis += 4;

  if (technical.llmsTxt.exists) {
    aiVis += 12;
    pushIssue({
      category: 'AI Search',
      severity: 'passed',
      title: 'llms.txt file found',
      explanation: 'Your website provides an llms.txt guide summarizing key pages for AI answer engines.',
      solution: 'Update llms.txt whenever major services, guides, or policies change.',
      affectedPages: ['/llms.txt'],
      impact: 'Medium',
      effort: 'Easy',
    });
  } else {
    pushIssue({
      category: 'AI Search',
      severity: 'info',
      title: 'No llms.txt file detected',
      explanation: 'An optional /llms.txt file gives AI tools a clean summary of your business and most important links.',
      solution: 'Use the ready-to-copy draft inside the AI Search Optimization tab to publish /llms.txt.',
      affectedPages: ['/llms.txt'],
      impact: 'Medium',
      effort: 'Easy',
    });
  }

  if (technical.robotsTxt.blockedAiBots.length > 0) {
    aiVis -= 10;
    pushIssue({
      category: 'AI Search',
      severity: 'warning',
      title: `AI crawlers restricted in robots.txt`,
      explanation: `Your robots.txt blocks: ${technical.robotsTxt.blockedAiBots.join(', ')}. Blocking search-oriented AI crawlers can reduce citations in AI answers.`,
      solution: 'Decide intentionally which AI crawlers should summarize your site (such as OAI-SearchBot or PerplexityBot) and update robots.txt accordingly.',
      affectedPages: ['/robots.txt'],
      impact: 'Medium',
      effort: 'Easy',
    });
  } else {
    aiVis += 6;
  }

  const questionHeadings = pages.flatMap((p) => [...p.h2s, ...p.h3s]).filter((h) => h.includes('?'));
  if (questionHeadings.length >= 2) {
    aiVis += 4;
  }

  const scores: AuditScores = {
    onPageSeo: clamp(onPage),
    technicalSeo: clamp(tech),
    contentQuality: clamp(content),
    performance,
    aiSearchVisibility: clamp(aiVis),
    overall: 0,
  };

  // Weighted overall average using only measured scores (never fabricate missing PageSpeed score)
  if (scores.performance !== null) {
    scores.overall = clamp(
      scores.onPageSeo * 0.24 +
        scores.technicalSeo * 0.22 +
        scores.contentQuality * 0.2 +
        scores.performance * 0.18 +
        scores.aiSearchVisibility * 0.16
    );
  } else {
    scores.overall = clamp(
      scores.onPageSeo * 0.29 +
        scores.technicalSeo * 0.27 +
        scores.contentQuality * 0.24 +
        scores.aiSearchVisibility * 0.2
    );
  }

  const severityOrder: Record<AuditIssue['severity'], number> = {
    critical: 0,
    warning: 1,
    info: 2,
    passed: 3,
  };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return { scores, issues };
}
