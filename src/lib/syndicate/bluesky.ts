// Bluesky gets short posts and threads per language. The last (or only) post of a piece carries a link card built
// from the post's share image.
// Docs: https://docs.bsky.app/docs/advanced-guides/posts (link facets and external embeds) and
// https://docs.bsky.app/docs/tutorials/creating-a-post (replies: root and parent, each a uri plus a cid).
import { env, request, type Outcome } from './outcome.ts';
import { withoutLinks, withUtm, type Post } from './post.ts';

const PDS = 'https://bsky.social/xrpc';
const MAX_GRAPHEMES = 300;
const MAX_THUMB_BYTES = 1_000_000;

const graphemes = (s: string): number => [...new Intl.Segmenter().segment(s)].length;

/**
 * The texts of a piece, one per post: João's texts, and the link alone on the last line of the last one. A short
 * post is a piece of one post. Every post is checked now, not on the day of its slot.
 */
export function blueskyTexts(post: Post, lang: 'pt' | 'en', posts: readonly string[]): { texts: string[]; link: string } {
  const link = withUtm(post.versions[lang].url, 'bluesky');
  const texts = posts.map((text, i) => {
    const last = i === posts.length - 1;
    if (!last && /https?:\/\//.test(text)) throw new Error(`${post.key}: Bluesky ${lang} post ${i + 1} has a link, only the last one may`);
    const full = last ? `${text}\n${link}` : text;
    const count = graphemes(full);
    if (count > MAX_GRAPHEMES) {
      throw new Error(`${post.key}: Bluesky ${lang} post ${i + 1} has ${count} graphemes${last ? ' with the link' : ''}, the limit is ${MAX_GRAPHEMES}`);
    }
    return full;
  });
  return { texts, link };
}

interface Session {
  readonly accessJwt: string;
  readonly did: string;
  readonly handle: string;
}

let session: Promise<Session> | undefined;
function login(): Promise<Session> {
  session ??= request('Bluesky', `${PDS}/com.atproto.server.createSession`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: env('BLUESKY_HANDLE'), password: env('BLUESKY_APP_PASSWORD') }),
  }).then((r) => r.json() as Promise<Session>);
  return session;
}

const postUrl = (handle: string, uri: string): string => `https://bsky.app/profile/${handle}/post/${uri.split('/').pop()}`;

interface FeedItem {
  readonly uri: string;
  readonly at: Date;
  readonly text: string;
}

/** João's last 100 Bluesky posts that are not replies (so the first post of every thread): uri, when, and text. */
async function blueskyFeed(): Promise<FeedItem[]> {
  const { accessJwt, did } = await login();
  const feed = (await (
    await request('Bluesky', `${PDS}/app.bsky.feed.getAuthorFeed?actor=${did}&limit=100&filter=posts_no_replies`, {
      headers: { Authorization: `Bearer ${accessJwt}` },
    })
  ).json()) as { feed: { post: { uri: string; indexedAt: string; author: { did: string }; record: { text: string } } }[] };
  // Reposts of other people's posts show up in the author feed too, and they do not take João's slots.
  return feed.feed
    .filter((item) => item.post.author.did === did)
    .map((item) => ({ uri: item.post.uri, at: new Date(item.post.indexedAt), text: item.post.record.text }));
}

/** The same feed as when and text, for matching what already went out. */
export async function blueskyHistory(): Promise<{ at: Date; text: string }[]> {
  return (await blueskyFeed()).map(({ at, text }) => ({ at, text }));
}

interface Created {
  readonly uri: string;
  readonly cid: string;
}

/** Publishes a piece: the first post, then each next one as a reply to the previous, with the link card on the last. */
export async function publishBluesky(post: Post, lang: 'pt' | 'en', posts: readonly string[], dryRun: boolean): Promise<Outcome> {
  const version = post.versions[lang];
  const { texts, link } = blueskyTexts(post, lang, posts);
  if (dryRun) {
    const sizes = texts.map((t) => `${graphemes(t)}/${MAX_GRAPHEMES} graphemes\n${t}`);
    return { kind: 'dry-run', preview: sizes.join('\n---\n') };
  }

  const { accessJwt, did, handle } = await login();
  const auth = { Authorization: `Bearer ${accessJwt}` };

  // The same blog URL is in several posts, so a piece is there when its first post is, by text.
  const existing = (await blueskyFeed()).find((item) => withoutLinks(item.text) === withoutLinks(texts[0]));
  if (existing) return { kind: 'already', url: postUrl(handle, existing.uri) };

  // Everything that can fail before the first post goes first, so a thread is not left half published for it.
  const image = new Uint8Array(await (await request('blog', version.ogImage)).arrayBuffer());
  if (image.byteLength > MAX_THUMB_BYTES) throw new Error(`${version.ogImage} has ${image.byteLength} bytes, Bluesky takes up to ${MAX_THUMB_BYTES}`);
  const { blob } = (await (
    await request('Bluesky', `${PDS}/com.atproto.repo.uploadBlob`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'image/png' },
      body: image,
    })
  ).json()) as { blob: unknown };

  // A piece counts as published once its first post exists (run.ts matches it by text), so a thread that fails
  // halfway is deleted again: the next run then posts it whole instead of never finishing it.
  const created: Created[] = [];
  try {
    await createThread(post, lang, texts, link, blob, auth, did, created);
  } catch (error) {
    const rollback = await Promise.allSettled(
      created.map((ref) =>
        request('Bluesky', `${PDS}/com.atproto.repo.deleteRecord`, {
          method: 'POST',
          headers: { ...auth, 'Content-Type': 'application/json' },
          body: JSON.stringify({ repo: did, collection: 'app.bsky.feed.post', rkey: ref.uri.split('/').pop() }),
        }),
      ),
    );
    const left = rollback.filter((r) => r.status === 'rejected').length;
    const what = left ? `${left} of its ${created.length} posts could NOT be deleted, delete them by hand` : `its ${created.length} posts were deleted`;
    throw new Error(`${error instanceof Error ? error.message : String(error)} (thread left half published: ${what})`);
  }
  return { kind: 'published', url: postUrl(handle, created[0].uri) };
}

/** Posts each text, every one after the first as a reply to the previous, pushing each post to `created` as it goes. */
async function createThread(
  post: Post,
  lang: 'pt' | 'en',
  texts: readonly string[],
  link: string,
  blob: unknown,
  auth: { Authorization: string },
  did: string,
  created: Created[],
): Promise<void> {
  const version = post.versions[lang];
  // Facet offsets are UTF-8 byte offsets, not string indexes.
  const bytes = new TextEncoder();
  let root: Created | undefined;
  let parent: Created | undefined;
  for (const [i, text] of texts.entries()) {
    const last = i === texts.length - 1;
    const byteStart = bytes.encode(text.slice(0, text.length - link.length)).byteLength;
    const record = {
      $type: 'app.bsky.feed.post',
      text,
      langs: [lang],
      createdAt: new Date().toISOString(),
      ...(last
        ? {
            facets: [
              {
                index: { byteStart, byteEnd: byteStart + bytes.encode(link).byteLength },
                features: [{ $type: 'app.bsky.richtext.facet#link', uri: link }],
              },
            ],
            embed: {
              $type: 'app.bsky.embed.external',
              external: { uri: link, title: version.title, description: version.description, thumb: blob },
            },
          }
        : {}),
      ...(root && parent ? { reply: { root, parent } } : {}),
    };
    const response = (await (
      await request('Bluesky', `${PDS}/com.atproto.repo.createRecord`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo: did, collection: 'app.bsky.feed.post', record }),
      })
    ).json()) as Created;
    const ref = { uri: response.uri, cid: response.cid };
    created.push(ref);
    root ??= ref;
    parent = ref;
  }
  if (!root) throw new Error(`${post.key}: Bluesky ${lang} piece has no posts`);
}
