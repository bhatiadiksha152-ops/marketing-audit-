import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AuditReport } from '../../shared/types.ts';
import { formatDateTime, formatLocation, getScoreLabel } from './format.ts';

function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  // Guard against spreadsheet formula injection
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeSlug(domain: string): string {
  return domain.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').replace(/^-|-$/g, '') || 'website';
}

export function exportIssuesCsv(report: AuditReport): void {
  const headers = ['Severity', 'Category', 'Title', 'Impact', 'Effort', 'Explanation', 'Recommended Solution', 'Affected Pages'];
  const rows = report.issues.map((i) => [
    i.severity,
    i.category,
    i.title,
    i.impact,
    i.effort,
    i.explanation,
    i.solution,
    i.affectedPages.join('; '),
  ]);
  const csv = [headers, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${safeSlug(report.domain)}-issues.csv`);
}

export function exportPagesCsv(report: AuditReport): void {
  const headers = [
    'URL',
    'HTTP Status',
    'Title',
    'Title Length',
    'Meta Description Length',
    'H1 Count',
    'Word Count',
    'Images Total',
    'Images Missing Alt',
    'Internal Links',
    'External Links',
    'Canonical Present',
    'JSON-LD Types',
  ];
  const rows = report.pages.map((p) => [
    p.url,
    p.statusCode,
    p.title,
    p.titleLength,
    p.metaDescriptionLength,
    p.h1s.length,
    p.wordCount,
    p.imagesTotal,
    p.imagesMissingAlt,
    p.internalLinksCount,
    p.externalLinksCount,
    p.canonicalUrl ? 'Yes' : 'No',
    p.jsonLdTypes.join('; '),
  ]);
  const csv = [headers, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${safeSlug(report.domain)}-pages.csv`);
}

export function exportKeywordsCsv(report: AuditReport): void {
  const headers = ['Source', 'Keyword', 'Count', 'Density %', 'Intent', 'Suggested Page / Angle'];
  const extractedRows = report.topKeywords.map((k) => ['On-Page Crawl', k.term, k.count, k.density, 'Detected', 'Existing content']);
  const primaryRows = report.ai.keywordResearch.primaryKeywords.map((k) => [
    'AI Primary Opportunity',
    k.keyword,
    '',
    '',
    k.intent,
    k.suggestedPage,
  ]);
  const longTailRows = report.ai.keywordResearch.longTailOpportunities.map((k) => [
    'AI Long-Tail Opportunity',
    k.keyword,
    '',
    '',
    k.intent,
    k.contentAngle,
  ]);
  const csv = [headers, ...extractedRows, ...primaryRows, ...longTailRows]
    .map((row) => row.map(sanitizeCsvCell).join(','))
    .join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${safeSlug(report.domain)}-keywords.csv`);
}

export function exportActionPlanCsv(report: AuditReport, completedIds: string[]): void {
  const completed = new Set(completedIds);
  const headers = ['Status', 'Priority', 'Timeline', 'Category', 'Title', 'Impact', 'Effort', 'Why It Matters', 'How To Fix', 'Expected Outcome'];
  const rows = report.ai.actionPlan.map((a) => [
    completed.has(a.id) ? 'Done' : 'Open',
    a.priority,
    a.timeline,
    a.category,
    a.title,
    a.impact,
    a.effort,
    a.whyItMatters,
    a.howToFix,
    a.expectedOutcome,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${safeSlug(report.domain)}-action-plan.csv`);
}

export function exportReportJson(report: AuditReport): void {
  const json = JSON.stringify(report, null, 2);
  triggerDownload(new Blob([json], { type: 'application/json;charset=utf-8;' }), `${safeSlug(report.domain)}-audit.json`);
}

export function exportReportPdf(report: AuditReport, completedIds: string[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  let y = 48;

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Digital Marketing Audit Report', margin, 46);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text(report.domain, margin, 68);
  doc.setFontSize(9.5);
  doc.text(
    `Generated ${formatDateTime(report.crawledAt)}  |  ${report.input.businessType}  |  Goal: ${report.input.mainGoal}`,
    margin,
    88
  );

  y = 136;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Executive Summary', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const summaryText = report.ai.available && report.ai.executiveSummary
    ? report.ai.executiveSummary
    : `Automated audit of ${report.domain} across ${report.pages.length} crawled page(s). Target location: ${formatLocation(report.input.targetLocation)}. Primary goal: ${report.input.mainGoal}.`;
  const summaryLines = doc.splitTextToSize(summaryText, pageWidth - margin * 2);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 16;

  // Scores table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Audit Score Overview', margin, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category', 'Score (0–100)', 'Rating']],
    body: [
      ['Overall Website Score', `${report.scores.overall}`, getScoreLabel(report.scores.overall)],
      ['On-Page SEO Score', `${report.scores.onPageSeo}`, getScoreLabel(report.scores.onPageSeo)],
      ['Technical SEO Score', `${report.scores.technicalSeo}`, getScoreLabel(report.scores.technicalSeo)],
      ['Content Quality Score', `${report.scores.contentQuality}`, getScoreLabel(report.scores.contentQuality)],
      [
        'Performance Score (Mobile)',
        report.scores.performance !== null ? `${report.scores.performance}` : 'Not measured',
        report.scores.performance !== null ? getScoreLabel(report.scores.performance) : 'PageSpeed data unavailable',
      ],
      ['AI Search Visibility Score', `${report.scores.aiSearchVisibility}`, getScoreLabel(report.scores.aiSearchVisibility)],
    ],
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9.5 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  // Technical & PageSpeed snapshot
  const afterScores = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 180;
  y = afterScores + 26;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Technical & Performance Snapshot', margin, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Check', 'Result']],
    body: [
      ['HTTPS Encryption', report.technical.httpsEnabled ? 'Enabled' : 'Not enabled'],
      ['Indexability', report.technical.indexabilitySignals.indexable ? 'Indexable' : 'Blocked or restricted'],
      ['robots.txt', report.technical.robotsTxt.exists ? (report.technical.robotsTxt.allowsCrawl ? 'Found (Allows crawl)' : 'Found (Blocks crawl)') : 'Missing'],
      ['sitemap.xml', report.technical.sitemapXml.exists ? `Found (${report.technical.sitemapXml.urlCount} URLs)` : 'Missing'],
      ['llms.txt', report.technical.llmsTxt.exists ? 'Found' : 'Not found'],
      ['Mobile Viewport', report.technical.mobileViewportConfigured ? 'Configured' : 'Missing'],
      ['Broken Links Checked', `${report.technical.brokenLinks.broken.length} broken of ${report.technical.brokenLinks.checkedCount} checked`],
      ['LCP / INP / CLS', report.pageSpeed.available ? `${report.pageSpeed.lcpDisplay || '—'} / ${report.pageSpeed.inpDisplay || '—'} / ${report.pageSpeed.clsDisplay || '—'}` : 'Not measured – PageSpeed data unavailable.'],
    ],
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9.5 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  // Page 2: Crawled Pages & Priority Issues
  doc.addPage();
  y = 46;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Crawled Pages Overview', margin, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Path', 'Status', 'Title Chars', 'Meta Chars', 'H1s', 'Words', 'Missing Alt']],
    body: report.pages.map((p) => [
      p.path || '/',
      String(p.statusCode),
      String(p.titleLength),
      String(p.metaDescriptionLength),
      String(p.h1s.length),
      String(p.wordCount),
      String(p.imagesMissingAlt),
    ]),
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  const afterPages = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 140;
  y = afterPages + 26;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Key Findings & Solutions', margin, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Severity', 'Category', 'Issue', 'Recommended Solution']],
    body: report.issues.map((i) => [
      i.severity.toUpperCase(),
      i.category,
      i.title,
      i.solution,
    ]),
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 58 },
      1: { cellWidth: 82 },
      2: { cellWidth: 140 },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  // Page 3: Prioritized Action Plan (if available)
  if (report.ai.available && report.ai.actionPlan.length > 0) {
    doc.addPage();
    y = 46;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Prioritized Action Plan', margin, y);
    y += 8;
    const completed = new Set(completedIds);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Priority', 'Timeline', 'Action', 'How To Fix', 'Done']],
      body: report.ai.actionPlan.map((a) => [
        a.priority,
        a.timeline,
        a.title,
        a.howToFix,
        completed.has(a.id) ? 'Yes' : 'No',
      ]),
      headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 56 },
        1: { cellWidth: 62 },
        2: { cellWidth: 135 },
        4: { cellWidth: 36 },
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
  }

  // Footer page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Digital Marketing Audit Tool  ·  ${report.domain}  ·  Page ${i} of ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 22,
      { align: 'center' }
    );
  }

  doc.save(`${safeSlug(report.domain)}-marketing-audit.pdf`);
}
