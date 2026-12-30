export type BusinessType =
  | 'Digital Marketing'
  | 'E-commerce'
  | 'Education'
  | 'Healthcare'
  | 'Food & Restaurant'
  | 'Technology'
  | 'Fashion & Lifestyle'
  | 'Professional Services'
  | 'Other';

export type TargetAudience =
  | 'Students'
  | 'Business Owners'
  | 'Professionals'
  | 'Freelancers'
  | 'General Consumers'
  | 'Custom Audience';

export type MainBusinessGoal =
  | 'Generate Leads'
  | 'Increase Sales'
  | 'Increase Website Traffic'
  | 'Improve Brand Awareness'
  | 'Increase Conversions';

export interface TargetLocation {
  country: string;
  city: string;
  region: string;
}

export interface AuditRequestInput {
  url: string;
  businessType: BusinessType;
  targetLocation: TargetLocation;
  targetAudience: TargetAudience;
  customAudience?: string;
  mainGoal: MainBusinessGoal;
}

export type AuditStageId =
  | 'connecting'
  | 'crawling'
  | 'seo_data'
  | 'technical'
  | 'performance'
  | 'content'
  | 'ai_search'
  | 'scoring'
  | 'report';

export type AuditStageStatus = 'pending' | 'in_progress' | 'completed' | 'warning';

export interface AuditStageDefinition {
  id: AuditStageId;
  label: string;
  defaultMessage: string;
}

export const AUDIT_STAGES: AuditStageDefinition[] = [
  { id: 'connecting', label: 'Connecting to Website', defaultMessage: 'Validating address and checking server response.' },
  { id: 'crawling', label: 'Crawling Website Pages', defaultMessage: 'Reading the homepage and discovering up to five key pages.' },
  { id: 'seo_data', label: 'Collecting SEO Data', defaultMessage: 'Extracting titles, headings, links, images, and metadata.' },
  { id: 'technical', label: 'Checking Technical SEO', defaultMessage: 'Inspecting HTTPS, robots.txt, sitemap.xml, llms.txt, and links.' },
  { id: 'performance', label: 'Analyzing Website Performance', defaultMessage: 'Checking mobile speed and Core Web Vitals.' },
  { id: 'content', label: 'Reviewing Content', defaultMessage: 'Evaluating depth, clarity, keyword spread, and gaps.' },
  { id: 'ai_search', label: 'Preparing AI Search Analysis', defaultMessage: 'Reviewing structured data and AI answer readiness.' },
  { id: 'scoring', label: 'Calculating Website Scores', defaultMessage: 'Computing transparent category scores from collected data.' },
  { id: 'report', label: 'Generating Final Report', defaultMessage: 'Assembling your dashboard, action plan, and exports.' },
];

export interface AuditProgressEvent {
  type: 'stage' | 'complete' | 'error';
  stageId?: AuditStageId;
  status?: AuditStageStatus;
  message?: string;
  progress?: number;
  report?: AuditReport;
  error?: string;
}

export interface KeywordCount {
  term: string;
  count: number;
  density: number;
}

export interface HeadingSummary {
  level: 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6';
  text: string;
}

export interface OpenGraphData {
  title: string | null;
  description: string | null;
  image: string | null;
  type: string | null;
  url: string | null;
}

export interface PageSeoData {
  url: string;
  path: string;
  statusCode: number;
  redirectChain: string[];
  title: string;
  titleLength: number;
  metaDescription: string;
  metaDescriptionLength: number;
  h1s: string[];
  h2s: string[];
  h3s: string[];
  h4s: string[];
  h5s: string[];
  h6s: string[];
  headingOutline: HeadingSummary[];
  wordCount: number;
  readingTimeMinutes: number;
  topKeywords: KeywordCount[];
  imagesTotal: number;
  imagesMissingAlt: number;
  sampleImagesMissingAlt: string[];
  internalLinksCount: number;
  externalLinksCount: number;
  internalLinks: string[];
  externalLinks: string[];
  canonicalUrl: string | null;
  metaRobots: string | null;
  viewport: string | null;
  language: string | null;
  openGraph: OpenGraphData;
  jsonLdCount: number;
  jsonLdTypes: string[];
  hasFaqSchema: boolean;
  hasOrgSchema: boolean;
  hasBreadcrumbSchema: boolean;
  hasArticleSchema: boolean;
  hasProductSchema: boolean;
  hasLocalBusinessSchema: boolean;
  fetchTimeMs: number;
  contentType: string | null;
  error?: string;
}

export interface BrokenLinkItem {
  url: string;
  sourcePage: string;
  statusCode: number | null;
  reason: string;
}

export interface TechnicalData {
  httpsEnabled: boolean;
  finalUrl: string;
  httpStatus: number;
  redirectCount: number;
  redirectChain: string[];
  robotsTxt: {
    exists: boolean;
    url: string;
    allowsCrawl: boolean;
    sitemapRefs: string[];
    blockedAiBots: string[];
    snippet: string;
  };
  sitemapXml: {
    exists: boolean;
    url: string;
    urlCount: number;
  };
  llmsTxt: {
    exists: boolean;
    url: string;
    snippet: string;
  };
  mobileViewportConfigured: boolean;
  indexabilitySignals: {
    indexable: boolean;
    hasNoIndex: boolean;
    hasNoFollow: boolean;
    hasCanonical: boolean;
    canonicalMatchesFinal: boolean;
    notes: string[];
  };
  brokenLinks: {
    checkedCount: number;
    broken: BrokenLinkItem[];
  };
  securityHeaders: {
    hsts: boolean;
    csp: boolean;
    xContentTypeOptions: boolean;
    xFrameOptions: boolean;
    referrerPolicy: boolean;
  };
}

export interface PageSpeedData {
  available: boolean;
  message: string;
  performanceScore: number | null;
  accessibilityScore: number | null;
  bestPracticesScore: number | null;
  seoScore: number | null;
  lcpMs: number | null;
  lcpDisplay: string | null;
  inpMs: number | null;
  inpDisplay: string | null;
  cls: number | null;
  clsDisplay: string | null;
  fcpMs: number | null;
  fcpDisplay: string | null;
  speedIndexMs: number | null;
  speedIndexDisplay: string | null;
  strategy: 'mobile';
  fetchedAt: string;
}

export type IssueCategory =
  | 'On-Page SEO'
  | 'Technical SEO'
  | 'Content'
  | 'Performance'
  | 'AI Search';

export type IssueSeverity = 'critical' | 'warning' | 'passed' | 'info';

export interface AuditIssue {
  id: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  explanation: string;
  solution: string;
  affectedPages: string[];
  impact: 'High' | 'Medium' | 'Low';
  effort: 'Easy' | 'Moderate' | 'Advanced';
}

export interface TopicIdea {
  title: string;
  targetKeyword: string;
  format: string;
  intent: string;
  outlinePoints: string[];
  businessValue: string;
}

export interface RewriteSuggestion {
  pageUrl: string;
  currentIssue: string;
  improvedTitle: string;
  improvedMetaDescription: string;
}

export interface ContentStrategyAI {
  summary: string;
  contentStrengths: string[];
  contentGaps: string[];
  topicIdeas: TopicIdea[];
  rewritingSuggestions: RewriteSuggestion[];
}

export interface PrimaryKeywordIdea {
  keyword: string;
  intent: string;
  relevance: 'High' | 'Medium' | 'Low';
  suggestedPage: string;
  competition: 'Low' | 'Medium' | 'High';
}

export interface LongTailIdea {
  keyword: string;
  intent: string;
  contentAngle: string;
  estimatedValue: string;
}

export interface KeywordResearchAI {
  summary: string;
  primaryKeywords: PrimaryKeywordIdea[];
  longTailOpportunities: LongTailIdea[];
  questionKeywords: string[];
}

export interface FaqDraft {
  question: string;
  answer: string;
}

export interface AiSearchOptimizationAI {
  readinessSummary: string;
  strengths: string[];
  gaps: string[];
  directAnswerRecommendations: string[];
  schemaRecommendations: string[];
  entityClarityNote: string;
  llmsTxtDraft: string;
  sampleFaqItems: FaqDraft[];
}

export interface ActionPlanItem {
  id: string;
  title: string;
  category: IssueCategory;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  timeline: 'Week 1' | 'Weeks 2-4' | 'Months 2-3';
  impact: 'High' | 'Medium' | 'Low';
  effort: 'Easy' | 'Moderate' | 'Advanced';
  whyItMatters: string;
  howToFix: string;
  expectedOutcome: string;
}

export interface AuditAiAnalysis {
  available: boolean;
  error?: string;
  executiveSummary: string;
  strengths: string[];
  topPriorities: string[];
  contentStrategy: ContentStrategyAI;
  keywordResearch: KeywordResearchAI;
  aiSearchOptimization: AiSearchOptimizationAI;
  actionPlan: ActionPlanItem[];
}

export interface AuditScores {
  overall: number;
  onPageSeo: number;
  technicalSeo: number;
  contentQuality: number;
  performance: number | null;
  aiSearchVisibility: number;
}

export interface AuditReport {
  id: string;
  input: AuditRequestInput;
  crawledAt: string;
  durationMs: number;
  domain: string;
  finalUrl: string;
  pages: PageSeoData[];
  topKeywords: KeywordCount[];
  technical: TechnicalData;
  pageSpeed: PageSpeedData;
  scores: AuditScores;
  issues: AuditIssue[];
  ai: AuditAiAnalysis;
}

export type NavSectionId =
  | 'dashboard'
  | 'website-audit'
  | 'seo-analysis'
  | 'content-strategy'
  | 'keyword-research'
  | 'technical-seo'
  | 'ai-search'
  | 'action-plan'
  | 'reports';

export interface SavedAuditSummary {
  id: string;
  domain: string;
  finalUrl: string;
  crawledAt: string;
  overallScore: number;
  businessType: BusinessType;
  mainGoal: MainBusinessGoal;
}
