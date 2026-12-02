// Bluesky gets a short post per language with a link card built from the post's share image.
// Docs: https://docs.bsky.app/docs/advanced-guides/posts (link facets and external embeds).
import { env, request, type Outcome } from './outcome.ts';
import { withUtm, type Post } from './post.ts';

const PDS = 'https://bsky.social/xrpc';
const MAX_GRAPHEMES = 300;
const MAX_THUMB_BYTES = 1_000_000;

const graphemes = (s: string): number => [...new Intl.Segmenter().segment(s)].length;
const withoutQuery = (url: string): string => url.split('?')[0];

/** The post text: João's text, then the link alone on the last line. */
export function blueskyText(post: Post, lang: 'pt' | 'en', text: string): { text: string; link: string } {
  const link = withUtm(post.versions[lang].url, 'bluesky');
  const full = `${text}\n${link}`;
  const count = graphemes(full);
  if (count > MAX_GRAPHEMES) throw new Error(`${post.key}: Bluesky ${lang} has ${count} graphemes with the link, the limit is ${MAX_GRAPHEMES}`);
  return { text: full, link };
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

/** João's last 100 Bluesky posts: when, and the link card URL without its query (null when there is none). */
export async function blueskyHistory(): Promise<{ at: Date; url: string | null }[]> {
  const { accessJwt, did } = await login();
  const feed = (await (
    await request('Bluesky', `${PDS}/app.bsky.feed.getAuthorFeed?actor=${did}&limit=100&filter=posts_no_replies`, {
      headers: { Authorization: `Bearer ${accessJwt}` },
    })
  ).json()) as { feed: { post: { indexedAt: string; author: { did: string }; record: { embed?: { external?: { uri: string } } } } }[] };
  // Reposts of other people's posts show up in the author feed too, and they do not take João's slots.
  return feed.feed
    .filter((item) => item.post.author.did === did)
    .map((item) => {
      const uri = item.post.record.embed?.external?.uri;
      return { at: new Date(item.post.indexedAt), url: uri === undefined ? null : withoutQuery(uri) };
    });
}

export async function publishBluesky(post: Post, lang: 'pt' | 'en', text: string, dryRun: boolean): Promise<Outcome> {
  const version = post.versions[lang];
  const { text: full, link } = blueskyText(post, lang, text);
  if (dryRun) return { kind: 'dry-run', preview: `${graphemes(full)}/${MAX_GRAPHEMES} graphemes\n${full}` };

  const { accessJwt, did, handle } = await login();
  const auth = { Authorization: `Bearer ${accessJwt}` };

  const feed = (await (
    await request('Bluesky', `${PDS}/app.bsky.feed.getAuthorFeed?actor=${did}&limit=100&filter=posts_no_replies`, { headers: auth })
  ).json()) as { feed: { post: { uri: string; record: { embed?: { external?: { uri: string } } } } }[] };
  const existing = feed.feed.find((item) => {
    const uri = item.post.record.embed?.external?.uri;
    return uri !== undefined && withoutQuery(uri) === version.url;
  });
  if (existing) return { kind: 'already', url: postUrl(handle, existing.post.uri) };

  const image = new Uint8Array(await (await request('blog', version.ogImage)).arrayBuffer());
  if (image.byteLength > MAX_THUMB_BYTES) throw new Error(`${version.ogImage} has ${image.byteLength} bytes, Bluesky takes up to ${MAX_THUMB_BYTES}`);
  const { blob } = (await (
    await request('Bluesky', `${PDS}/com.atproto.repo.uploadBlob`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'image/png' },
      body: image,
    })
  ).json()) as { blob: unknown };

  // Facet offsets are UTF-8 byte offsets, not string indexes.
  const bytes = new TextEncoder();
  const byteStart = bytes.encode(full.slice(0, full.length - link.length)).byteLength;
  const record = {
    $type: 'app.bsky.feed.post',
    text: full,
    langs: [lang],
    createdAt: new Date().toISOString(),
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
  };
  const created = (await (
    await request('Bluesky', `${PDS}/com.atproto.repo.createRecord`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ repo: did, collection: 'app.bsky.feed.post', record }),
    })
  ).json()) as { uri: string };
  return { kind: 'published', url: postUrl(handle, created.uri) };
}
