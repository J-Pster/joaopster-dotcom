// What the script cannot post goes to João as one GitHub issue per post: the Hacker News link
// (HN forbids automated submissions, so he clicks "submit" himself).
import { env, request } from './outcome.ts';
import type { Post } from './post.ts';

export function hackerNewsLink(post: Post): string {
  const { en } = post.versions;
  return `https://news.ycombinator.com/submitlink?u=${encodeURIComponent(en.url)}&t=${encodeURIComponent(en.title)}`;
}

const issueTitle = (post: Post): string => `[syndication] ${post.key}`;

// Link post on day 0, thread at +48h, article at +96h: each X piece gets its whole 48h ranking window
// before the next one reaches the same followers.
const X_ARTICLE_DELAY_MS = 96 * 60 * 60 * 1000;

function issueBody(post: Post, published: readonly string[], xArticle: boolean): string {
  // The X link post goes out minutes after this run, so the article date counts from now.
  const articleDay = new Date(Date.now() + X_ARTICLE_DELAY_MS).toISOString().slice(0, 16).replace('T', ' ');
  return [
    `**${post.versions.en.title}** is live. What went out or is scheduled:`,
    published.map((line) => `- ${line}`).join('\n'),
    `**Hacker News** (one click, then "submit"): ${hackerNewsLink(post)}`,
    ...(xArticle
      ? [`**X Article**, by hand, from ${articleDay} UTC: \`republish/${post.key}/x-article.md\`, \`x-article-cover.png\` and \`x-article-caption.md\`.`]
      : []),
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
 * The URL of the post's issue when it exists. The issue only opens after every platform worked, so it
 * marks the post as done: the hourly run then skips it, which keeps Buffer under its free-plan request
 * quota and never recreates a post João deleted in Buffer on purpose. Always undefined outside Actions.
 */
export async function doneIssue(post: Post): Promise<string | undefined> {
  if (!process.env.GITHUB_ACTIONS) return undefined;
  const issues = (await (await request('GitHub', `${issuesApi()}?state=all&per_page=100`, { headers: githubHeaders() })).json()) as {
    title: string;
    html_url: string;
  }[];
  return issues.find((i) => i.title === issueTitle(post))?.html_url;
}

/** `xArticle`: the post has an X link post, so the X Article follows it 96h later. */
export async function notify(post: Post, published: readonly string[], xArticle: boolean): Promise<string> {
  if (!process.env.GITHUB_ACTIONS) return `Hacker News: ${hackerNewsLink(post)}`;
  const api = issuesApi();
  const headers = githubHeaders();
  const existing = await doneIssue(post);
  if (existing) return `issue already open: ${existing}`;
  const created = (await (
    await request('GitHub', api, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: issueTitle(post), body: issueBody(post, published, xArticle) }),
    })
  ).json()) as { html_url: string };
  return `issue: ${created.html_url}`;
}
