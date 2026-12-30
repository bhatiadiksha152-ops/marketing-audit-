import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { z } from 'zod';
import type { AuditRequestInput } from '../shared/types.ts';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
  'ip6-localhost',
  'ip6-loopback',
]);

const BUSINESS_TYPES = [
  'Digital Marketing',
  'E-commerce',
  'Education',
  'Healthcare',
  'Food & Restaurant',
  'Technology',
  'Fashion & Lifestyle',
  'Professional Services',
  'Other',
] as const;

const TARGET_AUDIENCES = [
  'Students',
  'Business Owners',
  'Professionals',
  'Freelancers',
  'General Consumers',
  'Custom Audience',
] as const;

const MAIN_GOALS = [
  'Generate Leads',
  'Increase Sales',
  'Increase Website Traffic',
  'Improve Brand Awareness',
  'Increase Conversions',
] as const;

export const auditRequestSchema = z.object({
  url: z.string().trim().min(1, 'Please enter a website URL.').max(2048, 'URL is too long.'),
  businessType: z.enum(BUSINESS_TYPES),
  targetLocation: z.object({
    country: z.string().trim().max(100).default(''),
    city: z.string().trim().max(100).default(''),
    region: z.string().trim().max(100).default(''),
  }),
  targetAudience: z.enum(TARGET_AUDIENCES),
  customAudience: z.string().trim().max(120).optional().default(''),
  mainGoal: z.enum(MAIN_GOALS),
});

export function validateAuditInput(raw: unknown): AuditRequestInput {
  const parsed = auditRequestSchema.safeParse(raw);
  if (!parsed.success) {
    const firstMessage = parsed.error.issues[0]?.message || 'Invalid audit form input.';
    throw new Error(firstMessage);
  }
  return parsed.data;
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let result = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    result = (result << 8) | n;
  }
  return result >>> 0;
}

function inCidr4(ipInt: number, base: string, prefix: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);

  if (version === 4) {
    const ipInt = ipv4ToInt(ip);
    if (ipInt === null) return true;
    const blockedRanges: Array<[string, number]> = [
      ['0.0.0.0', 8],
      ['10.0.0.0', 8],
      ['100.64.0.0', 10],
      ['127.0.0.0', 8],
      ['169.254.0.0', 16],
      ['172.16.0.0', 12],
      ['192.0.0.0', 24],
      ['192.0.2.0', 24],
      ['192.168.0.0', 16],
      ['198.18.0.0', 15],
      ['198.51.100.0', 24],
      ['203.0.113.0', 24],
      ['224.0.0.0', 4],
      ['240.0.0.0', 4],
    ];
    return blockedRanges.some(([base, prefix]) => inCidr4(ipInt, base, prefix));
  }

  if (version === 6) {
    // Handle IPv4-mapped IPv6 addresses (e.g., ::ffff:127.0.0.1 or ::ffff:7f00:1)
    if (ip.startsWith('::ffff:')) {
      const rest = ip.slice('::ffff:'.length);
      if (net.isIP(rest) === 4) {
        return isPrivateOrBlockedIp(rest);
      }
      const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(rest);
      if (hexMatch) {
        const hi = parseInt(hexMatch[1], 16);
        const lo = parseInt(hexMatch[2], 16);
        const mapped = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateOrBlockedIp(mapped);
      }
    }
    if (ip === '::' || ip === '::1' || ip === '0:0:0:0:0:0:0:0' || ip === '0:0:0:0:0:0:0:1') {
      return true;
    }
    // Block unique local (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
    const firstHextet = parseInt(ip.split(':')[0] || '0', 16);
    if (Number.isNaN(firstHextet)) return true;
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    if ((firstHextet & 0xff00) === 0xff00) return true;
    if ((firstHextet & 0xffc0) === 0xfec0) return true;
    return false;
  }

  return true;
}

export function isBlockedHostname(rawHostname: string): boolean {
  const hostname = rawHostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!hostname) return true;
  if (BLOCKED_HOSTNAMES.has(hostname)) return true;
  if (
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.arpa')
  ) {
    return true;
  }
  if (net.isIP(hostname) !== 0) {
    return isPrivateOrBlockedIp(hostname);
  }
  // Reject non-standard hostname characters
  if (!/^[a-z0-9.-]+$/.test(hostname) || !hostname.includes('.')) {
    return true;
  }
  return false;
}

export function normalizeAndValidateUrl(rawUrl: string): URL {
  let candidate = rawUrl.trim();
  if (!candidate) {
    throw new Error('Please enter a website URL.');
  }

  // Block dangerous schemes before auto-prepending https://
  if (/^[a-z][a-z0-9+.-]*:/i.test(candidate) && !/^https?:\/\//i.test(candidate)) {
    throw new Error('Only public http:// and https:// website URLs are supported.');
  }

  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('The URL format is invalid. Please enter a valid address such as example.com.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only public http:// and https:// website URLs are supported.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded login credentials are not allowed.');
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Only standard web ports (80 and 443) are supported.');
  }

  if (isBlockedHostname(parsed.hostname)) {
    throw new Error('This address is private, local, or not publicly reachable.');
  }

  // Strip hash fragment before fetching
  parsed.hash = '';
  return parsed;
}

export interface SafeResolvedAddress {
  address: string;
  family: 4 | 6;
}

export async function assertPublicHostname(hostname: string): Promise<SafeResolvedAddress[]> {
  const cleanHost = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (isBlockedHostname(cleanHost)) {
    throw new Error('This address is private, local, or not publicly reachable.');
  }

  if (net.isIP(cleanHost) !== 0) {
    if (isPrivateOrBlockedIp(cleanHost)) {
      throw new Error('This IP address is private or restricted.');
    }
    return [{ address: cleanHost, family: net.isIP(cleanHost) === 6 ? 6 : 4 }];
  }

  let records: dns.LookupAddress[];
  try {
    records = await dns.promises.lookup(cleanHost, { all: true, verbatim: true });
  } catch {
    throw new Error(`Could not resolve domain name "${cleanHost}". Please check the spelling.`);
  }

  if (!records || records.length === 0) {
    throw new Error(`Domain "${cleanHost}" did not resolve to a public address.`);
  }

  const safeRecords: SafeResolvedAddress[] = [];
  for (const record of records) {
    if (isPrivateOrBlockedIp(record.address)) {
      throw new Error('The website resolves to a private or restricted network address.');
    }
    safeRecords.push({
      address: record.address,
      family: record.family === 6 ? 6 : 4,
    });
  }

  return safeRecords;
}

export interface SafeFetchOptions {
  method?: 'GET' | 'HEAD';
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  accept?: string;
  userAgent?: string;
}

export interface SafeFetchResponse {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
  finalUrl: string;
  redirectChain: string[];
  fetchTimeMs: number;
}

function singlePinnedRequest(
  targetUrl: URL,
  resolved: SafeResolvedAddress,
  options: SafeFetchOptions
): Promise<{
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  body: string;
}> {
  const isHttps = targetUrl.protocol === 'https:';
  const transport = isHttps ? https : http;
  const timeoutMs = options.timeoutMs ?? 10000;
  const maxBytes = options.maxBytes ?? 2_500_000;
  const method = options.method ?? 'GET';

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err: Error | null, value?: { statusCode: number; headers: http.IncomingHttpHeaders; body: string }) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else if (value) resolve(value);
    };

    const req = transport.request(
      {
        protocol: targetUrl.protocol,
        hostname: targetUrl.hostname,
        port: targetUrl.port ? Number(targetUrl.port) : isHttps ? 443 : 80,
        path: `${targetUrl.pathname}${targetUrl.search}`,
        method,
        timeout: timeoutMs,
        headers: {
          'User-Agent':
            options.userAgent ??
            'Mozilla/5.0 (compatible; DigitalMarketingAuditTool/1.0; +https://example.invalid/bot)',
          Accept: options.accept ?? 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'identity',
          Connection: 'close',
        },
        // Pin DNS resolution to the pre-verified public IP address to prevent DNS rebinding
        lookup: (_hostname, opts, cb) => {
          if (opts && typeof opts === 'object' && 'all' in opts && opts.all) {
            cb(null, [{ address: resolved.address, family: resolved.family }] as unknown as string, resolved.family);
          } else {
            cb(null, resolved.address, resolved.family);
          }
        },
        ...(isHttps ? { servername: targetUrl.hostname } : {}),
      },
      (res) => {
        const statusCode = res.statusCode ?? 0;

        if (method === 'HEAD') {
          res.resume();
          finish(null, { statusCode, headers: res.headers, body: '' });
          return;
        }

        // For redirects, drain without reading huge body
        if (statusCode >= 300 && statusCode < 400 && res.headers.location) {
          res.resume();
          finish(null, { statusCode, headers: res.headers, body: '' });
          return;
        }

        const chunks: Buffer[] = [];
        let totalBytes = 0;

        res.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > maxBytes) {
            res.destroy();
            req.destroy();
            finish(new Error('Response exceeded the safe maximum download size.'));
            return;
          }
          chunks.push(chunk);
        });

        res.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf-8');
          finish(null, { statusCode, headers: res.headers, body });
        });

        res.on('error', (err) => {
          finish(err instanceof Error ? err : new Error('Failed while reading website response.'));
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      finish(new Error('The website took too long to respond.'));
    });

    req.on('error', (err) => {
      finish(err instanceof Error ? err : new Error('Could not connect to the website.'));
    });

    req.end();
  });
}

export async function safeFetch(rawUrl: string, options: SafeFetchOptions = {}): Promise<SafeFetchResponse> {
  const maxRedirects = options.maxRedirects ?? 5;
  const startTime = Date.now();
  let currentUrl = normalizeAndValidateUrl(rawUrl);
  const redirectChain: string[] = [];

  for (let hop = 0; hop <= maxRedirects; hop++) {
    // Re-check DNS resolution on every hop before connecting
    const resolvedAddresses = await assertPublicHostname(currentUrl.hostname);
    const chosen = resolvedAddresses[0];

    const res = await singlePinnedRequest(currentUrl, chosen, options);
    const isRedirect = res.statusCode >= 300 && res.statusCode < 400 && Boolean(res.headers.location);

    if (isRedirect) {
      if (hop === maxRedirects) {
        throw new Error('The website redirected too many times.');
      }
      const locationRaw = Array.isArray(res.headers.location) ? res.headers.location[0] : res.headers.location;
      if (!locationRaw) {
        throw new Error('The website returned an invalid redirect.');
      }
      redirectChain.push(currentUrl.toString());
      let nextUrl: URL;
      try {
        nextUrl = new URL(locationRaw, currentUrl);
      } catch {
        throw new Error('The website returned a malformed redirect address.');
      }
      // Re-validate redirect target scheme, hostname, port, and credentials
      currentUrl = normalizeAndValidateUrl(nextUrl.toString());
      continue;
    }

    return {
      statusCode: res.statusCode,
      headers: res.headers,
      body: res.body,
      finalUrl: currentUrl.toString(),
      redirectChain,
      fetchTimeMs: Date.now() - startTime,
    };
  }

  throw new Error('The website redirected too many times.');
}

export function sanitizeDisplayText(value: string, maxLen = 500): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function isSafePublicHref(href: string): boolean {
  try {
    const u = new URL(href);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string | null {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) {
      if (Array.isArray(v)) return v[0] ?? null;
      return v ?? null;
    }
  }
  return null;
}
