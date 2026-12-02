// Dev.to gets the full EN post with canonical_url pointing to the blog, so Google credits the blog.
// Docs: https://developers.forem.com/api/v1
import { env, request, type Outcome } from './outcome.ts';
import { SITE, withUtm, type Post } from './post.ts';

const API = 'https://dev.to/api';

const HTML_ENTITIES: Record<string, string> = { '&quot;': '"', '&amp;': '&', '&#39;': "'", '&lt;': '<', '&gt;': '>' };
const decodeEntities = (s: string): string => s.replace(/&(?:quot|amp|#39|lt|gt);/g, (e) => HTML_ENTITIES[e]);

/** alt text -> absolute image URL, read from the live page, where Astro has already processed the images. */
async function liveImages(pageUrl: string): Promise<Map<string, string>> {
  const html = await (await request('blog', pageUrl)).text();
  const images = new Map<string, string>();
  for (const tag of html.match(/<img\b[^>]*>/g) ?? []) {
    const alt = tag.match(/\balt="([^"]*)"/)?.[1];
    const src = tag.match(/\bsrc="([^"]*)"/)?.[1];
    if (alt !== undefined && src !== undefined) images.set(decodeEntities(alt), new URL(src, SITE).href);
  }
  return images;
}

/**
 * The EN post body with every relative link and image turned into an absolute URL, plus the footer
 * whose links carry `?utm_source=<source>`. Dev.to and the X article both use it.
 */
export async function englishBody(post: Post, source: string): Promise<string> {
  const { en, pt, es } = post.versions;
  const images = await liveImages(en.url);
  // Fenced code blocks (the odd segments of the split) stay as written: a `](/x)` there is code, not a link.
  const body = en.body
    .split(/(^(?:```|~~~)[\s\S]*?^(?:```|~~~)[ \t]*$)/m)
    .map((part, i) => (i % 2 === 1 ? part : absolutize(part, images, post.key, en.url)))
    .join('');
  return [
    body,
    '---',
    `Originally published on [joaopster.com](${withUtm(en.url, source)}). The post is also in [Portuguese](${withUtm(pt.url, source)}) and [Spanish](${withUtm(es.url, source)}).`,
  ].join('\n\n');
}

function absolutize(text: string, images: Map<string, string>, key: string, pageUrl: string): string {
  const out = text
    .replace(/!\[([^\]]*)\]\((?!https?:)[^)]+\)/g, (_, alt: string) => {
      const src = images.get(alt);
      if (!src) throw new Error(`${key}: image "${alt}" not found on ${pageUrl}`);
      return `![${alt}](${src})`;
    })
    .replace(/\]\(\/([^)]*)\)/g, `](${SITE}/$1)`);
  const leftover = out.match(/\]\((?!https?:|#)[^)]+\)/);
  if (leftover) throw new Error(`${key}: relative link the script cannot convert: ${leftover[0]}`);
  return out;
}

const headers = () => ({
  'api-key': env('DEV_TO_TOKEN'),
  Accept: 'application/vnd.forem.api-v1+json',
  'Content-Type': 'application/json',
});

/** What João already published on Dev.to: when, the blog post it points to (canonical_url) and the article's own link. */
export async function devtoHistory(): Promise<{ at: Date; url: string | null; link: string }[]> {
  const mine = (await (await request('Dev.to', `${API}/articles/me/published?per_page=1000`, { headers: headers() })).json()) as {
    canonical_url: string | null;
    published_at: string;
    url: string;
  }[];
  return mine.map((a) => ({ at: new Date(a.published_at), url: a.canonical_url, link: a.url }));
}

export async function publishDevto(post: Post, tags: readonly string[], dryRun: boolean): Promise<Outcome> {
  const { en } = post.versions;
  const body = await englishBody(post, 'devto');
  if (dryRun) return { kind: 'dry-run', preview: `"${en.title}" [${tags.join(', ')}], ${body.length} chars, canonical ${en.url}` };

  const mine = (await (await request('Dev.to', `${API}/articles/me/all?per_page=1000`, { headers: headers() })).json()) as {
    canonical_url: string | null;
    url: string;
  }[];
  const existing = mine.find((a) => a.canonical_url === en.url);
  if (existing) return { kind: 'already', url: existing.url };

  const article = {
    title: en.title,
    body_markdown: body,
    published: true,
    description: en.description,
    tags,
    canonical_url: en.url,
    main_image: en.ogImage,
  };
  const created = (await (
    await request('Dev.to', `${API}/articles`, { method: 'POST', headers: headers(), body: JSON.stringify({ article }) })
  ).json()) as { url: string };
  return { kind: 'published', url: created.url };
}
