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
 * Inside GitHub Actions, opens the issue once per post (GITHUB_TOKEN and GITHUB_REPOSITORY come from
 * the runner). On João's machine there is no token, so it only prints the links.
 */
const issuesApi = (): string => `https://api.github.com/repos/${env('GITHUB_REPOSITORY')}/issues`;
const githubHeaders = () => ({ Authorization: `Bearer ${env('GITHUB_TOKEN')}`, Accept: 'application/vnd.github+json' });

/**
 * The URL of the post's issue when it exists. The issue opens once every Buffer piece of the post is
 * scheduled, so later runs never touch Buffer for that post again, and never recreate a post João deleted
 * in Buffer on purpose. Always undefined outside Actions.
 */
export async function announcedIssue(post: Post): Promise<string | undefined> {
  if (!process.env.GITHUB_ACTIONS) return undefined;
  const issues = (await (await request('GitHub', `${issuesApi()}?state=all&per_page=100`, { headers: githubHeaders() })).json()) as {
    title: string;
    html_url: string;
  }[];
  return issues.find((i) => i.title === issueTitle(post))?.html_url;
}

export async function notify(post: Post, calendar: readonly CalendarLine[]): Promise<string> {
  if (!process.env.GITHUB_ACTIONS) return `Hacker News: ${hackerNewsLink(post)}`;
  const api = issuesApi();
  const headers = githubHeaders();
  const existing = await announcedIssue(post);
  if (existing) return `issue already open: ${existing}`;
  const created = (await (
    await request('GitHub', api, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: issueTitle(post), body: issueBody(post, calendar) }),
    })
  ).json()) as { html_url: string };
  return `issue: ${created.html_url}`;
}
