// Parses GitHub's public contributions calendar HTML (no API token required).
// Pure functions: safe at build time (Node), in Cloudflare Workers, and in tests.

export interface GithubActivityDay {
  readonly date: string;
  readonly count: number;
}

export interface GithubActivityData {
  readonly username: string;
  readonly totalContributions: number;
  /** Chronological ascending (oldest first), up to ~365-371 days. */
  readonly days: readonly GithubActivityDay[];
}

const DEFAULT_USERNAME = 'J-Pster';

const CELL_TAG_RE = /<td\b[^>]*\bContributionCalendar-day\b[^>]*>/g;
const ATTR_DATE_RE = /\bdata-date="(\d{4}-\d{2}-\d{2})"/;
const ATTR_ID_RE = /\bid="([^"]+)"/;
const TOOLTIP_RE = /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
const COUNT_RE = /(\d[\d,]*)\s+contributions?/i;

export function parseGithubContributionsHtml(
  html: string,
  username: string = DEFAULT_USERNAME,
): GithubActivityData {
  const idToDate = new Map<string, string>();
  const dateCounts = new Map<string, number>();

  for (const match of html.matchAll(CELL_TAG_RE)) {
    const tag = match[0];
    const date = tag.match(ATTR_DATE_RE)?.[1];
    const id = tag.match(ATTR_ID_RE)?.[1];
    if (!date) continue;
    dateCounts.set(date, 0);
    if (id) idToDate.set(id, date);
  }

  for (const match of html.matchAll(TOOLTIP_RE)) {
    const targetId = match[1];
    const text = match[2].trim();
    const date = idToDate.get(targetId);
    if (!date) continue;
    const numMatch = text.match(COUNT_RE);
    const count = numMatch ? Number(numMatch[1].replace(/,/g, '')) : 0;
    if (Number.isFinite(count) && count >= 0) {
      dateCounts.set(date, count);
    }
  }

  const days: GithubActivityDay[] = [...dateCounts.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, count]) => ({ date, count }));

  const totalContributions = days.reduce((sum, day) => sum + day.count, 0);

  return { username, totalContributions, days };
}

export async function fetchGithubActivity(
  username: string = DEFAULT_USERNAME,
): Promise<GithubActivityData> {
  const res = await fetch(`https://github.com/users/${encodeURIComponent(username)}/contributions`, {
    headers: {
      'User-Agent': 'joaopster-site',
      Accept: 'text/html',
    },
  });
  if (!res.ok) {
    throw new Error(`GitHub contributions fetch failed: ${res.status}`);
  }
  const html = await res.text();
  const parsed = parseGithubContributionsHtml(html, username);
  if (parsed.days.length === 0) {
    throw new Error('GitHub contributions HTML contained zero calendar days');
  }
  return parsed;
}
