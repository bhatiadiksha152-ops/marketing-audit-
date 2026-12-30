import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import type { AuditProgressEvent, AuditReport, AuditStageId, AuditStageStatus, PageSeoData } from './shared/types.ts';
import { aggregateKeywords, collectTechnicalSignals, crawlHomepage, crawlInternalPages } from './server/crawler.ts';
import { generateAiAuditAnalysis } from './server/gemini.ts';
import { fetchPageSpeedInsights } from './server/pagespeed.ts';
import { calculateScoresAndIssues } from './server/scoring.ts';
import { validateAuditInput } from './server/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Lightweight in-memory concurrency/rate guard per IP
const activeAudits = new Map<string, number>();
const MAX_CONCURRENT_GLOBAL = 6;
let globalRunning = 0;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Digital Marketing Audit Tool' });
});

app.post('/api/audit/stream', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  const ipCount = activeAudits.get(clientIp) ?? 0;

  if (ipCount >= 2) {
    res.status(429).json({ error: 'Please wait for your current audit to finish before starting another.' });
    return;
  }
  if (globalRunning >= MAX_CONCURRENT_GLOBAL) {
    res.status(503).json({ error: 'The audit service is currently busy. Please try again shortly.' });
    return;
  }

  let input;
  try {
    input = validateAuditInput(req.body);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid request payload.' });
    return;
  }

  // Configure Server-Sent Events stream
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  const emit = (event: AuditProgressEvent) => {
    if (clientClosed || res.writableEnded) return;
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  const emitStage = (stageId: AuditStageId, status: AuditStageStatus, message: string, progress: number) => {
    emit({ type: 'stage', stageId, status, message, progress });
  };

  activeAudits.set(clientIp, ipCount + 1);
  globalRunning += 1;
  const startTime = Date.now();

  try {
    // Stage 1: Connecting to Website
    emitStage('connecting', 'in_progress', 'Validating URL and establishing a safe connection...', 5);
    const { homepage, rawHeaders, origin } = await crawlHomepage(input.url);
    const domain = new URL(homepage.url).hostname.replace(/^www\./i, '');
    emitStage(
      'connecting',
      'completed',
      `Connected to ${domain} (HTTP ${homepage.statusCode}).`,
      12
    );

    // Stage 2: Crawling Website Pages
    emitStage('crawling', 'in_progress', 'Discovering up to 5 relevant internal pages...', 16);
    let internalPages: PageSeoData[] = [];
    try {
      internalPages = await crawlInternalPages(homepage, 5);
      emitStage(
        'crawling',
        'completed',
        internalPages.length > 0
          ? `Crawled homepage and ${internalPages.length} internal page${internalPages.length === 1 ? '' : 's'}.`
          : 'Crawled homepage (no additional crawlable internal pages found).',
        26
      );
    } catch {
      emitStage('crawling', 'warning', 'Could not fetch secondary pages. Continuing with homepage.', 26);
    }

    const pages = [homepage, ...internalPages];

    // Stage 3: Collecting SEO Data
    emitStage('seo_data', 'in_progress', 'Extracting titles, headings, links, images, and metadata...', 32);
    const topKeywords = aggregateKeywords(pages, 20);
    const totalImages = pages.reduce((sum, p) => sum + p.imagesTotal, 0);
    emitStage(
      'seo_data',
      'completed',
      `Analyzed ${pages.length} page${pages.length === 1 ? '' : 's'}, ${topKeywords.length} recurring keywords, and ${totalImages} images.`,
      40
    );

    // Stage 4: Checking Technical SEO
    emitStage('technical', 'in_progress', 'Checking HTTPS, robots.txt, sitemap.xml, llms.txt, and links...', 46);
    const technical = await collectTechnicalSignals(homepage, pages, origin, rawHeaders);
    emitStage(
      'technical',
      'completed',
      `Checked ${technical.brokenLinks.checkedCount} links, robots.txt (${technical.robotsTxt.exists ? 'found' : 'missing'}), and sitemap (${technical.sitemapXml.exists ? 'found' : 'missing'}).`,
      56
    );

    // Stage 5: Analyzing Website Performance (PageSpeed Insights)
    emitStage('performance', 'in_progress', 'Requesting mobile speed and Core Web Vitals from Google PageSpeed...', 60);
    const pageSpeed = await fetchPageSpeedInsights(homepage.url);
    emitStage(
      'performance',
      pageSpeed.available ? 'completed' : 'warning',
      pageSpeed.available
        ? `Measured mobile Performance score: ${pageSpeed.performanceScore ?? 'N/A'}/100.`
        : 'Not measured – PageSpeed data unavailable. Continuing with remaining checks.',
      68
    );

    // Stage 6 & 7: Reviewing Content & Scoring prep
    emitStage('content', 'in_progress', 'Reviewing word count depth, structure, and keyword clarity...', 72);
    const avgWords = Math.round(pages.reduce((sum, p) => sum + p.wordCount, 0) / Math.max(1, pages.length));
    const prelimResult = calculateScoresAndIssues(pages, technical, pageSpeed);
    emitStage(
      'content',
      'completed',
      `Reviewed content depth (~${avgWords} words average per page).`,
      78
    );

    // Stage 7: Preparing AI Search Analysis (Gemini structured JSON)
    emitStage('ai_search', 'in_progress', 'Generating tailored strategy, keywords, and AI search guidance...', 82);
    const aiAnalysis = await generateAiAuditAnalysis({
      input,
      domain,
      pages,
      topKeywords,
      technical,
      pageSpeed,
      scores: prelimResult.scores,
      issues: prelimResult.issues,
    });
    emitStage(
      'ai_search',
      aiAnalysis.available ? 'completed' : 'warning',
      aiAnalysis.available
        ? 'Completed content strategy, keyword research, and AI search readiness analysis.'
        : 'AI insights unavailable right now. Core crawl audit is complete.',
      91
    );

    // Stage 8: Calculating Website Scores
    emitStage('scoring', 'in_progress', 'Finalizing category scores and issue severities...', 94);
    const { scores, issues } = prelimResult;
    emitStage(
      'scoring',
      'completed',
      `Overall Website Score: ${scores.overall}/100.`,
      97
    );

    // Stage 9: Generating Final Report
    emitStage('report', 'in_progress', 'Assembling dashboard views and downloadable report data...', 98);
    const report: AuditReport = {
      id: crypto.randomUUID(),
      input,
      crawledAt: new Date().toISOString(),
      durationMs: Date.now() - startTime,
      domain,
      finalUrl: homepage.url,
      pages,
      topKeywords,
      technical,
      pageSpeed,
      scores,
      issues,
      ai: aiAnalysis,
    };
    emitStage('report', 'completed', 'Audit report ready.', 100);
    emit({ type: 'complete', progress: 100, report });
  } catch (err) {
    const safeMsg =
      err instanceof Error ? err.message : 'Unable to complete the website audit. Please try again.';
    emit({ type: 'error', error: safeMsg });
  } finally {
    globalRunning = Math.max(0, globalRunning - 1);
    const nextIpCount = (activeAudits.get(clientIp) ?? 1) - 1;
    if (nextIpCount <= 0) activeAudits.delete(clientIp);
    else activeAudits.set(clientIp, nextIpCount);
    if (!res.writableEnded) res.end();
  }
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Digital Marketing Audit Tool server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
