export function getScoreLabel(score: number | null): string {
  if (score === null) return 'Not measured';
  if (score >= 85) return 'Strong';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Needs work';
  return 'Critical';
}

export function getScoreTextClass(score: number | null): string {
  if (score === null) return 'text-slate-500 dark:text-slate-400';
  if (score >= 80) return 'text-emerald-700 dark:text-emerald-400';
  if (score >= 55) return 'text-amber-700 dark:text-amber-400';
  return 'text-red-700 dark:text-red-400';
}

export function getScoreBarColor(score: number | null): string {
  if (score === null) return '#94a3b8';
  if (score >= 80) return '#16a34a';
  if (score >= 55) return '#d97706';
  return '#dc2626';
}

export function getScoreStrokeClass(score: number | null): string {
  if (score === null) return 'stroke-slate-300 dark:stroke-slate-700';
  if (score >= 80) return 'stroke-emerald-600 dark:stroke-emerald-500';
  if (score >= 55) return 'stroke-amber-500 dark:stroke-amber-400';
  return 'stroke-red-600 dark:stroke-red-500';
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDuration(ms: number): string {
  const sec = Math.max(1, Math.round(ms / 1000));
  return `${sec}s`;
}

export function isValidClientHref(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateUrlClient(raw: string): { valid: boolean; normalized: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Please enter a website URL.' };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Please enter a standard public website starting with http:// or https://.',
    };
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: withProtocol,
        error: 'Please include a valid domain name, such as example.com.',
      };
    }
    const lowerHost = parsed.hostname.toLowerCase();
    if (lowerHost === 'localhost' || lowerHost.endsWith('.local') || lowerHost.endsWith('.internal')) {
      return {
        valid: false,
        normalized: withProtocol,
        error: 'Local or private network addresses cannot be audited.',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalized: withProtocol,
      error: 'Please enter a valid website address (for example, yourbusiness.com).',
    };
  }
}

export function formatLocation(location: { country: string; city: string; region: string }): string {
  const parts = [location.city, location.region, location.country].map((s) => s.trim()).filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Global';
}
