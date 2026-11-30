// X and LinkedIn go out through Buffer (free plan), which publishes for us at a set time.
// Docs: https://developers.buffer.com (GraphQL at https://api.buffer.com, personal API key as a Bearer token).
// Each post is scheduled with createPost (mode customScheduled, dueAt). Before scheduling, the channel's
// posts since the blog post's pubDate are read, and a post with the same text is not scheduled again.
import { env, request, type Outcome } from './outcome.ts';
import { SITE, withUtm, type LinkedinTexts, type Post } from './post.ts';

const API = 'https://api.buffer.com';
const X_MAX = 280;
const X_URL_LENGTH = 23;
const LINKEDIN_MAX = 3000;
const LINKEDIN_COMMENT_MAX = 1250;

type Service = 'twitter' | 'linkedin';

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await request('Buffer', API, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('BUFFER_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length || !body.data) throw new Error(`Buffer: ${body.errors?.map((e) => e.message).join('; ') ?? 'empty response'}`);
  return body.data;
}

interface Account {
  readonly organizationId: string;
  readonly channels: readonly { id: string; service: string; name: string; linkShortening: { isEnabled: boolean } }[];
}

let account: Promise<Account> | undefined;
function bufferAccount(): Promise<Account> {
  account ??= (async () => {
    const { account: me } = await gql<{ account: { organizations: { id: string; name: string }[] } }>(
      'query { account { organizations { id name } } }',
    );
    if (me.organizations.length !== 1) {
      throw new Error(`Buffer: expected one organization, found ${me.organizations.map((o) => o.name).join(', ') || 'none'}`);
    }
    const organizationId = me.organizations[0].id;
    const { channels } = await gql<{ channels: Account['channels'] }>(
      'query ($organizationId: OrganizationId!) { channels(input: { organizationId: $organizationId }) { id service name linkShortening { isEnabled } } }',
      { organizationId },
    );
    return { organizationId, channels };
  })();
  return account;
}

async function channelId(service: Service): Promise<string> {
  const matches = (await bufferAccount()).channels.filter((c) => c.service === service);
  if (matches.length !== 1) throw new Error(`Buffer: expected one ${service} channel, found ${matches.length}`);
  const [channel] = matches;
  // A shortened link changes the saved text, so the duplicate check below would never match.
  if (channel.linkShortening.isEnabled) throw new Error(`Buffer: turn off link shortening on the ${service} channel (${channel.name})`);
  return channel.id;
}

// X weighs Latin text and common punctuation as 1 and everything else (emoji, CJK) as 2 (twitter-text v3).
const LIGHT_RANGES = [
  [0x0000, 0x10ff],
  [0x2000, 0x200d],
  [0x2010, 0x201f],
  [0x2032, 0x2037],
] as const;
const isLight = (codePoint: number): boolean => LIGHT_RANGES.some(([from, to]) => codePoint >= from && codePoint <= to);

/** X's weighted length: every URL counts as 23, an emoji or a CJK character as 2. */
export function xLength(text: string): number {
  const urls = text.match(/https?:\/\/\S+/g) ?? [];
  const rest = urls.reduce((t, url) => t.replace(url, ''), text);
  const weight = [...new Intl.Segmenter().segment(rest)].reduce(
    (sum, { segment }) => sum + ([...segment].every((c) => isLight(c.codePointAt(0) ?? 0)) ? 1 : 2),
    0,
  );
  return weight + urls.length * X_URL_LENGTH;
}

function checkX(text: string, where: string): void {
  const length = xLength(text);
  if (length > X_MAX) throw new Error(`${where} has ${length} characters on X (URL counted as ${X_URL_LENGTH}), the limit is ${X_MAX}`);
}

/** The X link post: João's text, then the URL alone on the last line. */
export function xPostText(post: Post, lang: 'pt' | 'en', text: string): string {
  const full = `${text}\n${withUtm(post.versions[lang].url, 'x')}`;
  checkX(full, `${post.key}: X ${lang} post`);
  return full;
}

/** The X thread: only the last post carries the URL, because the first one is the only one most people see. */
export function xThreadTexts(post: Post, lang: 'pt' | 'en', posts: readonly string[]): string[] {
  const withLink = posts.map((p, i) => (i === posts.length - 1 ? `${p}\n${withUtm(post.versions[lang].url, 'x-thread')}` : p));
  withLink.forEach((p, i) => {
    if (i < posts.length - 1 && /https?:\/\//.test(p)) throw new Error(`${post.key}: X ${lang} thread post ${i + 1} has a link, only the last one may`);
    checkX(p, `${post.key}: X ${lang} thread post ${i + 1}`);
  });
  return withLink;
}

/** The LinkedIn post: João's text, then the EN URL alone on the last line (his decision of 2026-11-29). */
export function linkedinText(post: Post, text: string): string {
  const full = `${text}\n\n${withUtm(post.versions.en.url, 'linkedin')}`;
  if (full.length > LINKEDIN_MAX) throw new Error(`${post.key}: LinkedIn post has ${full.length} characters, the limit is ${LINKEDIN_MAX}`);
  return full;
}

export const carouselUrl = (post: Post): string => `${SITE}/syndication/${post.key}/carousel-en.pdf`;

async function alreadyScheduled(post: Post, channel: string, text: string): Promise<string | undefined> {
  const { organizationId } = await bufferAccount();
  const startDate = new Date(post.pubDate.getTime() - 24 * 60 * 60 * 1000).toISOString();
  type Page = {
    posts: {
      edges: { node: { id: string; text: string | null; dueAt: string | null } }[] | null;
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  let after: string | null = null;
  do {
    const { posts }: Page = await gql<Page>(
      `query ($input: PostsInput!, $after: String) {
        posts(first: 100, after: $after, input: $input) { edges { node { id text dueAt } } pageInfo { hasNextPage endCursor } }
      }`,
      { input: { organizationId, filter: { channelIds: [channel], startDate } }, after },
    );
    const same = posts.edges?.find((e) => e.node.text?.trim() === text.trim());
    if (same) return `Buffer post ${same.node.id}, due ${same.node.dueAt ?? 'unscheduled'}`;
    after = posts.pageInfo.hasNextPage ? posts.pageInfo.endCursor : null;
  } while (after);
  return undefined;
}

interface Scheduled {
  readonly service: Service;
  readonly text: string;
  readonly dueAt: Date;
  readonly metadata?: Record<string, unknown>;
  readonly assets?: readonly Record<string, unknown>[];
}

async function schedule(post: Post, item: Scheduled, dryRun: boolean): Promise<Outcome> {
  if (dryRun) return { kind: 'dry-run', preview: `due ${item.dueAt.toISOString()}\n${item.text}` };
  const channel = await channelId(item.service);
  const existing = await alreadyScheduled(post, channel, item.text);
  if (existing) return { kind: 'already', url: existing };
  const input = {
    channelId: channel,
    text: item.text,
    schedulingType: 'automatic',
    mode: 'customScheduled',
    dueAt: item.dueAt.toISOString(),
    metadata: item.metadata,
    assets: item.assets ?? [],
  };
  const { createPost } = await gql<{
    createPost: { __typename: string; post?: { id: string; dueAt: string }; message?: string };
  }>(
    `mutation ($input: CreatePostInput!) {
      createPost(input: $input) {
        __typename
        ... on PostActionSuccess { post { id dueAt } }
        ... on MutationError { message }
      }
    }`,
    { input },
  );
  if (!createPost.post) throw new Error(`Buffer createPost: ${createPost.message ?? createPost.__typename}`);
  return { kind: 'published', url: `Buffer post ${createPost.post.id}, due ${createPost.post.dueAt}` };
}

export function scheduleXPost(post: Post, lang: 'pt' | 'en', text: string, dueAt: Date, dryRun: boolean): Promise<Outcome> {
  return schedule(post, { service: 'twitter', text: xPostText(post, lang, text), dueAt }, dryRun);
}

export function scheduleXThread(post: Post, lang: 'pt' | 'en', posts: readonly string[], dueAt: Date, dryRun: boolean): Promise<Outcome> {
  const thread = xThreadTexts(post, lang, posts);
  const preview = { service: 'twitter' as const, text: thread[0], dueAt, metadata: { twitter: { thread: thread.map((text) => ({ text })) } } };
  return dryRun
    ? Promise.resolve({ kind: 'dry-run', preview: `due ${dueAt.toISOString()}\n${thread.join('\n---\n')}` })
    : schedule(post, preview, false);
}

export async function scheduleLinkedin(
  post: Post,
  linkedin: LinkedinTexts,
  dueAt: Date,
  dryRun: boolean,
): Promise<Outcome> {
  const { documentTitle, comment: firstComment } = linkedin;
  const text = linkedinText(post, linkedin.text);
  if (firstComment.length > LINKEDIN_COMMENT_MAX) {
    throw new Error(`${post.key}: LinkedIn first comment has ${firstComment.length} characters, the limit is ${LINKEDIN_COMMENT_MAX}`);
  }
  if (documentTitle !== undefined) {
    // Buffer fetches the PDF at publish time, so it must already be public on the site.
    const { status } = await fetch(carouselUrl(post), { method: 'HEAD' });
    if (status !== 200) throw new Error(`${post.key}: ${carouselUrl(post)} -> ${status}. Put the PDF in public/syndication/${post.key}/ and deploy.`);
  }
  const item: Scheduled = {
    service: 'linkedin',
    text,
    dueAt,
    metadata: { linkedin: { firstComment } },
    assets:
      documentTitle === undefined
        ? []
        : [{ document: { url: carouselUrl(post), thumbnailUrl: post.versions.en.ogImage, title: documentTitle } }],
  };
  if (dryRun) {
    const doc = documentTitle === undefined ? 'no document' : `document "${documentTitle}" ${carouselUrl(post)}`;
    return { kind: 'dry-run', preview: `due ${dueAt.toISOString()}, ${text.length} chars, ${doc}\n${text}\nfirst comment:\n${firstComment}` };
  }
  return schedule(post, item, false);
}
