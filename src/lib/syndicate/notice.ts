// One GitHub issue per post tells João when each piece goes out and what he posts by hand: the X Article on
// its slot, and the Hacker News link (HN forbids automated submissions, so he clicks "submit" himself).
import { env, request } from './outcome.ts';
import type { Post } from './post.ts';

/** One piece of the post in the calendar, for example "qui 03/12 14:00 · X EN post 1 · Buffer post ...". */
export interface CalendarLine {
  readonly at: Date;
  readonly line: string;
}

export function hackerNewsLink(post: Post): string {
  const { en } = post.versions;
  return `https://news.ycombinator.com/submitlink?u=${encodeURIComponent(en.url)}&t=${encodeURIComponent(en.title)}`;
}

const issueTitle = (post: Post): string => `[syndication] ${post.key}`;

function issueBody(post: Post, calendar: readonly CalendarLine[]): string {
  return [
    `**${post.versions.en.title}** is live. Its calendar (America/Sao_Paulo):`,
    [...calendar].sort((a, b) => a.at.getTime() - b.at.getTime()).map(({ line }) => `- ${line}`).join('\n'),
    `The X Article goes by hand on its slot: \`republish/${post.key}/x-article.md\`, \`x-article-cover.png\` and \`x-article-caption.md\`. Dev.to, TabNews and Bluesky go out by themselves on theirs.`,
    `**Instagram bio**, on the day of the Instagram carousel: ${post.versions.pt.url}?utm_source=instagram`,
    `**Hacker News** (one click, then "submit"): ${hackerNewsLink(post)}`,
    'Close this issue when you are done.',
  ].join('\n\n');
}

/**
 * Where the announcements go. 'issue': GitHub issues of the site's repository, which email João (the Worker cron,
 * with the GITHUB_SYNDICATION_TOKEN secret). 'console': printed only (the CLI on João's machine, which has no token).
 */
export type Notifier = 'issue' | 'console';

const ISSUES_API = 'https://api.github.com/repos/J-Pster/joaopster-dotcom/issues';
const FAILURES_TITLE = '[syndication] failed runs';

const githubHeaders = () => ({
  Authorization: `Bearer ${env('GITHUB_SYNDICATION_TOKEN')}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  // GitHub rejects requests without a User-Agent, and fetch in a Worker sends none.
  'User-Agent': 'joaopster-site-syndicate',
});

async function findIssue(title: string): Promise<{ number: number; html_url: string; state: string } | undefined> {
  const issues = (await (await request('GitHub', `${ISSUES_API}?state=all&per_page=100`, { headers: githubHeaders() })).json()) as {
    number: number;
    title: string;
    html_url: string;
    state: string;
  }[];
  return issues.find((i) => i.title === title);
}

/**
 * The URL of the post's issue when it exists. The issue opens once every Buffer piece of the post is
 * scheduled, so later runs never touch Buffer for that post again, and never recreate a post João deleted
 * in Buffer on purpose. Always undefined for the console, which never opens one.
 */
export async function announcedIssue(post: Post, notifier: Notifier): Promise<string | undefined> {
  if (notifier === 'console') return undefined;
  return (await findIssue(issueTitle(post)))?.html_url;
}

export async function notify(post: Post, calendar: readonly CalendarLine[], notifier: Notifier): Promise<string> {
  if (notifier === 'console') return `Hacker News: ${hackerNewsLink(post)}`;
  const existing = await announcedIssue(post, notifier);
  if (existing) return `issue already open: ${existing}`;
  const created = (await (
    await request('GitHub', ISSUES_API, {
      method: 'POST',
      headers: githubHeaders(),
      body: JSON.stringify({ title: issueTitle(post), body: issueBody(post, calendar) }),
    })
  ).json()) as { html_url: string };
  return `issue: ${created.html_url}`;
}

/** The failures of a run as one comparable value: two runs that failed the same way have the same signature. */
export const failureSignature = (errors: readonly string[]): string => errors.join('\n');

/**
 * Tells João a cron run failed, as a comment on a single issue (reopened when he closed it), so GitHub emails him.
 * A Worker cron has no failure email of its own. The publisher runs every 15 minutes, so a failure that repeats
 * (`previous` is the signature of the last one reported) is not commented again while the issue is open: only a
 * new or changed failure is. A closed issue counts as João having dealt with it, so the same failure reopens it.
 */
export async function reportFailure(at: Date, errors: readonly string[], previous: string | null): Promise<void> {
  const body = [`Run of ${at.toISOString()} failed:`, '```', ...errors, '```'].join('\n');
  const issue = await findIssue(FAILURES_TITLE);
  if (!issue) {
    await request('GitHub', ISSUES_API, { method: 'POST', headers: githubHeaders(), body: JSON.stringify({ title: FAILURES_TITLE, body }) });
    return;
  }
  if (issue.state === 'open' && previous === failureSignature(errors)) return;
  if (issue.state !== 'open') {
    await request('GitHub', `${ISSUES_API}/${issue.number}`, { method: 'PATCH', headers: githubHeaders(), body: JSON.stringify({ state: 'open' }) });
  }
  await request('GitHub', `${ISSUES_API}/${issue.number}/comments`, { method: 'POST', headers: githubHeaders(), body: JSON.stringify({ body }) });
}
