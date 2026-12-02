// X, LinkedIn and Instagram go out through Buffer, which publishes for us at a set time.
// Docs: https://developers.buffer.com (GraphQL at https://api.buffer.com, personal API key as a Bearer token).
// Each post is scheduled with createPost (mode customScheduled, dueAt) at the slot schedule.ts gives it. What the
// channel already has comes from bufferHistory, which index.ts matches by text so nothing is scheduled twice.
import { env, request, type Outcome } from './outcome.ts';
import { carouselPdfName, instagramSlidePath, SITE, withUtm, type InstagramTexts, type LinkedinPiece, type Post } from './post.ts';

const API = 'https://api.buffer.com';
const X_MAX = 280;
const X_URL_LENGTH = 23;
const LINKEDIN_MAX = 3000;
const LINKEDIN_COMMENT_MAX = 1250;

const INSTAGRAM_CAPTION_MAX = 2200;
const INSTAGRAM_HASHTAGS_MAX = 30;

export type Service = 'twitter' | 'linkedin' | 'instagram';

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

/** LinkedIn carousel PDF number `n` (1-based), which syndicate:build copies from republish/<key>/. */
export const carouselUrl = (post: Post, n: number): string => `${SITE}/syndication/${post.key}/${carouselPdfName(n)}`;

/** Slide `slide` (1-based) of Instagram carousel `n`, which syndicate:build copies from republish/<key>/carousel-pt(-N)/. */
export const instagramSlideUrl = (post: Post, n: number, slide: number): string =>
  `${SITE}/syndication/${post.key}/${instagramSlidePath(n, slide)}`;

/** Buffer fetches every file at publish time, so each must already be public on the site. */
async function assertPublic(post: Post, urls: readonly string[]): Promise<void> {
  const statuses = await Promise.all(urls.map(async (url) => ({ url, status: (await fetch(url, { method: 'HEAD' })).status })));
  const missing = statuses.filter((s) => s.status !== 200).map((s) => `${s.url} -> ${s.status}`);
  if (missing.length) throw new Error(`${post.key}: not on the site yet, deploy first: ${missing.join(', ')}`);
}

/** The Instagram caption, as it goes out. Captions take no links, so the post sits behind "link na bio". */
export function instagramCaption(post: Post, caption: string): string {
  if (caption.length > INSTAGRAM_CAPTION_MAX) throw new Error(`${post.key}: Instagram caption has ${caption.length} characters, the limit is ${INSTAGRAM_CAPTION_MAX}`);
  const hashtags = caption.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  if (hashtags > INSTAGRAM_HASHTAGS_MAX) throw new Error(`${post.key}: Instagram caption has ${hashtags} hashtags, the limit is ${INSTAGRAM_HASHTAGS_MAX}`);
  if (/https?:\/\//.test(caption)) throw new Error(`${post.key}: Instagram caption has a link, which Instagram does not make clickable`);
  return caption;
}

/**
 * What the channel has from `since` on (sent, scheduled, failed or waiting for approval): text, time, status and,
 * once the network has the post, its link there (Post.externalLink; null while it is still scheduled).
 */
export async function bufferHistory(service: Service, since: Date): Promise<{ text: string; at: Date; status: string; link: string | null }[]> {
  const { organizationId } = await bufferAccount();
  const channel = await channelId(service);
  type Page = {
    posts: {
      edges: { node: { text: string | null; dueAt: string | null; status: string; externalLink: string | null } }[] | null;
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
    };
  };
  const found: { text: string; at: Date; status: string; link: string | null }[] = [];
  // One query per group: on 2026-12-01 a filter mixing scheduled/sending/sent with error or needs_approval
  // came back empty, with no error, which would have scheduled everything twice.
  for (const status of [['scheduled', 'sending', 'sent'], ['error'], ['needs_approval']]) {
    let after: string | null = null;
    do {
      const { posts }: Page = await gql<Page>(
        `query ($input: PostsInput!, $after: String) {
          posts(first: 100, after: $after, input: $input) { edges { node { text dueAt status externalLink } } pageInfo { hasNextPage endCursor } }
        }`,
        {
          input: {
            organizationId,
            filter: { channelIds: [channel], status, dueAt: { start: since.toISOString() } },
            sort: [{ field: 'dueAt', direction: 'asc' }],
          },
          after,
        },
      );
      for (const { node } of posts.edges ?? []) {
        if (node.dueAt === null) throw new Error(`Buffer: a ${service} post listed as scheduled or sent has no dueAt`);
        found.push({ text: (node.text ?? '').trim(), at: new Date(node.dueAt), status: node.status, link: node.externalLink || null });
      }
      after = posts.pageInfo.hasNextPage ? posts.pageInfo.endCursor : null;
    } while (after);
  }
  return found;
}

interface Scheduled {
  readonly service: Service;
  readonly text: string;
  readonly dueAt: Date;
  readonly metadata?: Record<string, unknown>;
  readonly assets?: readonly Record<string, unknown>[];
}

/** Creates the post in Buffer. The caller already checked, through bufferHistory, that it is not there. */
async function schedule(item: Scheduled): Promise<Outcome> {
  const input = {
    channelId: await channelId(item.service),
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

const preview = (dueAt: Date, text: string): Outcome => ({ kind: 'dry-run', preview: `due ${dueAt.toISOString()}\n${text}` });

export function scheduleXPost(post: Post, lang: 'pt' | 'en', text: string, dueAt: Date, dryRun: boolean): Promise<Outcome> {
  const full = xPostText(post, lang, text);
  return dryRun ? Promise.resolve(preview(dueAt, full)) : schedule({ service: 'twitter', text: full, dueAt });
}

export function scheduleXThread(post: Post, lang: 'pt' | 'en', posts: readonly string[], dueAt: Date, dryRun: boolean): Promise<Outcome> {
  const thread = xThreadTexts(post, lang, posts);
  return dryRun
    ? Promise.resolve(preview(dueAt, thread.join('\n---\n')))
    : schedule({ service: 'twitter', text: thread[0], dueAt, metadata: { twitter: { thread: thread.map((text) => ({ text })) } } });
}

function checkLinkedinComment(post: Post, comment: string): void {
  if (comment.length > LINKEDIN_COMMENT_MAX) {
    throw new Error(`${post.key}: LinkedIn first comment has ${comment.length} characters, the limit is ${LINKEDIN_COMMENT_MAX}`);
  }
}

/** A LinkedIn post: a carousel (PDF document) or a text only, each with the link on the last line and an optional first comment. */
export async function scheduleLinkedin(post: Post, piece: LinkedinPiece, dueAt: Date, dryRun: boolean): Promise<Outcome> {
  const { comment: firstComment } = piece;
  const text = linkedinText(post, piece.text);
  if (firstComment !== undefined) checkLinkedinComment(post, firstComment);
  const document =
    piece.kind === 'carousel' ? { url: carouselUrl(post, piece.n), title: piece.documentTitle } : undefined;
  if (document) await assertPublic(post, [document.url]);
  if (dryRun) {
    const doc = document ? `document "${document.title}" ${document.url}` : 'text only';
    const comment = firstComment === undefined ? 'no first comment' : `first comment:\n${firstComment}`;
    return { kind: 'dry-run', preview: `due ${dueAt.toISOString()}, ${text.length} chars, ${doc}\n${text}\n${comment}` };
  }
  return schedule({
    service: 'linkedin',
    text,
    dueAt,
    metadata: firstComment === undefined ? undefined : { linkedin: { firstComment } },
    assets: document ? [{ document: { url: document.url, thumbnailUrl: post.versions.en.ogImage, title: document.title } }] : [],
  });
}

/** The Instagram carousel: the PT slides with their alt text, and the caption. */
export async function scheduleInstagram(post: Post, instagram: InstagramTexts, dueAt: Date, dryRun: boolean): Promise<Outcome> {
  const text = instagramCaption(post, instagram.caption);
  const slides = instagram.alts.map((altText, i) => ({ url: instagramSlideUrl(post, instagram.n, i + 1), altText }));
  await assertPublic(post, slides.map((s) => s.url));
  if (dryRun) {
    return { kind: 'dry-run', preview: `due ${dueAt.toISOString()}, ${slides.length} slides, ${text.length} chars\n${text}` };
  }
  return schedule({
    service: 'instagram',
    text,
    dueAt,
    // Buffer's own Instagram example: type post, several image assets make the carousel.
    metadata: { instagram: { type: 'post', shouldShareToFeed: true } },
    assets: slides.map(({ url, altText }) => ({ image: { url, metadata: { altText } } })),
  });
}
