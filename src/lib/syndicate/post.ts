// Reads one blog post in its three languages and the texts João approved for each platform.
//
// The texts live in syndication/<key>.md (key = the post's file name), committed with the post. Each platform
// has `## ` headings with fenced blocks under them. A heading present means "publish there", a heading absent
// means "not on this platform". A heading can repeat: each occurrence is one piece, and the order of the
// occurrences is the order of the sequence on the channel.
//
//   ## Dev.to              tags, comma separated (up to 4, lowercase letters and digits). The body is the EN post.
//   ## TabNews             the PT summary in markdown, fenced with ~~~~ (it holds code blocks). The script adds the footer.
//   ## X PT / ## X EN      the short X posts, one block each, without the link. The script adds the URL as the last line.
//   ## X Fio PT / EN       an X thread (repeatable): one block per post, 2 or more. The script adds the URL to the last post.
//   ## Bluesky PT / EN     the short Bluesky posts, one block each, without the link. The script adds the URL as the last line.
//   ## Bluesky Fio PT / EN a Bluesky thread (repeatable): one block per post, 2 or more. The URL and the link card go on the last post.
//   ## LinkedIn carrossel  (repeatable) 3 blocks: the EN text without the link, the first comment exactly as it goes out,
//                          the document title. Carousel 1 is public/syndication/<key>/carousel-en.pdf, carousel N is carousel-en-N.pdf.
//   ## LinkedIn texto      (repeatable) 1 or 2 blocks: the EN text without the link, the optional first comment. No document.
//   ## Instagram           (repeatable) the PT caption exactly as it goes out (no links: "link na bio"), then one alt text
//                          per slide (2 to 10). Carousel 1 is public/syndication/<key>/instagram/01.png..., carousel N is instagram-N/.
//
// `npm run syndicate:build -- <key>` writes this file from the texts João approved in republish/<key>/.

export const SITE = 'https://joaopster.com';
export const LANGS = ['pt', 'en', 'es'] as const;
export type Lang = (typeof LANGS)[number];

const URL_PREFIX: Record<Lang, string> = { pt: '/pt', en: '', es: '/es' };

export interface PostVersion {
  readonly lang: Lang;
  readonly title: string;
  readonly description: string;
  readonly body: string;
  readonly url: string;
  readonly ogImage: string;
}

export interface Post {
  readonly key: string;
  readonly pubDate: Date;
  readonly versions: Readonly<Record<Lang, PostVersion>>;
}

export type ShortLang = 'pt' | 'en';

/** The pieces of one channel and language. */
export interface ShortTexts {
  /** The short posts, in the order they go out. No two start with the same text (the publisher tells them apart by it). */
  readonly posts: readonly string[];
  /** The threads, in the order they go out, one block per post. */
  readonly threads: readonly (readonly string[])[];
}

export interface InstagramTexts {
  /** 1-based position among the carousels of the post. */
  readonly n: number;
  readonly caption: string;
  /** One per slide, in order: slide k is instagramSlidePath(n, k). */
  readonly alts: readonly string[];
}

export type LinkedinPiece =
  | { readonly kind: 'carousel'; readonly n: number; readonly text: string; readonly comment: string; readonly documentTitle: string }
  | { readonly kind: 'text'; readonly n: number; readonly text: string; readonly comment?: string };

export interface Syndication {
  readonly devto?: { readonly tags: readonly string[] };
  readonly tabnews?: { readonly body: string };
  readonly bluesky: Readonly<Record<ShortLang, ShortTexts>>;
  readonly x: Readonly<Record<ShortLang, ShortTexts>>;
  /** In the order they appear in the file; `n` counts per kind. */
  readonly linkedin: readonly LinkedinPiece[];
  readonly instagram: readonly InstagramTexts[];
}

/** The file name, under public/syndication/<key>/, of LinkedIn carousel PDF number `n` (1-based). */
export const carouselPdfName = (n: number): string => (n === 1 ? 'carousel-en.pdf' : `carousel-en-${n}.pdf`);

/** The folder, under public/syndication/<key>/, of the slides of Instagram carousel `n` (1-based). */
export const instagramDirName = (n: number): string => (n === 1 ? 'instagram' : `instagram-${n}`);

/** The path, under public/syndication/<key>/, of slide `slide` (1-based) of Instagram carousel `n`. */
export const instagramSlidePath = (n: number, slide: number): string => `${instagramDirName(n)}/${String(slide).padStart(2, '0')}.png`;

/**
 * Where the publisher reads the files from: the disk for the CLI (scripts/syndicate/fileSource.ts), the files
 * bundled into the Worker at build time for the hourly cron (bundledSource.ts).
 */
export interface Source {
  /** The keys of every syndication/<key>.md, README.md excluded. */
  keys(): Promise<string[]>;
  /** syndication/<key>.md, or undefined when the post has none (not opted in). */
  syndication(key: string): Promise<string | undefined>;
  /** src/content/blog/<lang>/<key>.md. */
  blogPost(lang: Lang, key: string): Promise<string>;
}

/** Reads `key: 'value'`, `key: "value"` or `key: value` from the frontmatter, or undefined when absent. */
function frontmatterValue(frontmatter: string, key: string): string | undefined {
  const line = frontmatter.split(/\r?\n/).find((l) => l.startsWith(`${key}:`));
  if (!line) return undefined;
  const raw = line.slice(key.length + 1).trim();
  if (raw.startsWith("'")) return raw.slice(1, -1).replaceAll("''", "'");
  if (raw.startsWith('"')) return JSON.parse(raw) as string;
  return raw;
}

function required(frontmatter: string, key: string, file: string): string {
  const value = frontmatterValue(frontmatter, key);
  if (value === undefined) throw new Error(`${file}: frontmatter has no "${key}"`);
  return value;
}

async function readVersion(source: Source, key: string, lang: Lang): Promise<PostVersion & { pubDate: Date }> {
  const file = `src/content/blog/${lang}/${key}.md`;
  const text = await source.blogPost(lang, key);
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: no frontmatter`);
  const [, frontmatter, body] = match;
  const slug = frontmatterValue(frontmatter, 'slug') ?? key;
  const pubDate = new Date(required(frontmatter, 'pubDate', file));
  if (Number.isNaN(pubDate.getTime())) throw new Error(`${file}: pubDate is not a date`);
  return {
    lang,
    pubDate,
    title: required(frontmatter, 'title', file),
    description: required(frontmatter, 'description', file),
    body: body.trim(),
    url: `${SITE}${URL_PREFIX[lang]}/blog/${slug}/`,
    ogImage: `${SITE}/og/${lang}/${slug}.png`,
  };
}

export async function readPost(source: Source, key: string): Promise<Post> {
  const [pt, en, es] = await Promise.all(LANGS.map((lang) => readVersion(source, key, lang)));
  return { key, pubDate: pt.pubDate, versions: { pt, en, es } };
}

const HEADINGS = [
  'Dev.to',
  'TabNews',
  'X PT',
  'X EN',
  'X Fio PT',
  'X Fio EN',
  'Bluesky PT',
  'Bluesky EN',
  'Bluesky Fio PT',
  'Bluesky Fio EN',
  'LinkedIn carrossel',
  'LinkedIn texto',
  'Instagram',
] as const;
type Heading = (typeof HEADINGS)[number];

/** One occurrence of a `## ` heading and the contents of its fenced blocks. */
export interface Section {
  readonly heading: Heading;
  readonly blocks: readonly string[];
}

/** Splits the file into its `## ` sections, one per occurrence, in file order. */
export function fencedSections(source: string, file: string): Section[] {
  const sections: { heading: Heading; blocks: string[] }[] = [];
  let fence: string | undefined;
  let block: string[] = [];
  for (const line of source.split(/\r?\n/)) {
    if (fence) {
      if (line.trim() === fence) {
        const current = sections.at(-1);
        if (!current) throw new Error(`${file}: fenced block outside a known heading`);
        current.blocks.push(block.join('\n').trim());
        fence = undefined;
        block = [];
      } else {
        block.push(line);
      }
      continue;
    }
    const title = line.match(/^## (.+)$/)?.[1].trim();
    if (title !== undefined) {
      if (!(HEADINGS as readonly string[]).includes(title)) {
        throw new Error(`${file}: unknown heading "## ${title}" (known: ${HEADINGS.join(', ')})`);
      }
      sections.push({ heading: title as Heading, blocks: [] });
      continue;
    }
    const opening = line.match(/^(`{3,}|~{3,})/)?.[1];
    if (opening) fence = opening;
  }
  if (fence) throw new Error(`${file}: unclosed fenced block`);
  return sections;
}

function parseTags(raw: string, file: string): readonly string[] {
  const tags = raw.split(',').map((t) => t.trim()).filter(Boolean);
  if (tags.length === 0 || tags.length > 4) throw new Error(`${file}: Dev.to needs 1 to 4 tags, got ${tags.length}`);
  const bad = tags.filter((t) => !/^[a-z0-9]+$/.test(t));
  if (bad.length) throw new Error(`${file}: Dev.to tags must be lowercase letters and digits only: ${bad.join(', ')}`);
  return tags;
}

/** The approved texts of an already split file. Pure, so tests feed it text without a Source. */
export function parseSyndication(text: string, file: string): Syndication {
  const sections = fencedSections(text, file);
  const of = (heading: Heading): Section[] => sections.filter((s) => s.heading === heading);
  const once = (heading: Heading): string | undefined => {
    const found = of(heading);
    if (found.length > 1) throw new Error(`${file}: "${heading}" appears ${found.length} times, it takes one block`);
    if (found.length === 0) return undefined;
    if (found[0].blocks.length !== 1) throw new Error(`${file}: "${heading}" needs one block, has ${found[0].blocks.length}`);
    return found[0].blocks[0];
  };
  const bounded = (section: Section, min: number, max: number): readonly string[] => {
    if (section.blocks.length < min || section.blocks.length > max) {
      const want = min === max ? String(min) : max === Infinity ? `at least ${min}` : `${min} to ${max}`;
      throw new Error(`${file}: "${section.heading}" needs ${want} blocks, has ${section.blocks.length}`);
    }
    return section.blocks;
  };
  // X refuses a post identical to a recent one, and the publisher matches what already went out by text, so no two
  // pieces of a channel and language may start with the same text.
  const short = (channel: 'X' | 'Bluesky', lang: 'PT' | 'EN'): ShortTexts => {
    const posts = of(`${channel} ${lang}`).flatMap((s) => s.blocks);
    const threads = of(`${channel} Fio ${lang}`).map((s) => bounded(s, 2, Infinity));
    const heads = [...posts, ...threads.map((t) => t[0])];
    if (new Set(heads).size !== heads.length) throw new Error(`${file}: "${channel} ${lang}" has two pieces that start with the same text`);
    return { posts, threads };
  };
  const counts = { carousel: 0, text: 0 };
  const linkedin = sections.flatMap((s): LinkedinPiece[] => {
    if (s.heading === 'LinkedIn carrossel') {
      const [text, comment, documentTitle] = bounded(s, 3, 3);
      return [{ kind: 'carousel', n: ++counts.carousel, text, comment, documentTitle }];
    }
    if (s.heading === 'LinkedIn texto') {
      const [text, comment] = bounded(s, 1, 2);
      return [{ kind: 'text', n: ++counts.text, text, comment }];
    }
    return [];
  });
  if (new Set(linkedin.map((p) => p.text)).size !== linkedin.length) throw new Error(`${file}: two LinkedIn pieces have the same text`);
  const instagram = of('Instagram').map((s, i): InstagramTexts => {
    // The Instagram API takes 2 to 10 items in a carousel (the app takes 20, the API does not): the caption plus 2 to 10 alts.
    const [caption, ...alts] = bounded(s, 3, 11);
    return { n: i + 1, caption, alts };
  });
  if (new Set(instagram.map((i) => i.caption)).size !== instagram.length) throw new Error(`${file}: two Instagram carousels have the same caption`);
  const tags = once('Dev.to');
  const tabnews = once('TabNews');
  return {
    devto: tags === undefined ? undefined : { tags: parseTags(tags, file) },
    tabnews: tabnews === undefined ? undefined : { body: tabnews },
    bluesky: { pt: short('Bluesky', 'PT'), en: short('Bluesky', 'EN') },
    x: { pt: short('X', 'PT'), en: short('X', 'EN') },
    linkedin,
    instagram,
  };
}

/** The approved texts for the post, or undefined when the post has no syndication file (not opted in). */
export async function readSyndication(source: Source, key: string): Promise<Syndication | undefined> {
  const text = await source.syndication(key);
  return text === undefined ? undefined : parseSyndication(text, `syndication/${key}.md`);
}

/** The URLs that do not answer 200 directly (empty when the post is live in every language). */
export async function notLive(post: Post): Promise<string[]> {
  const checks = await Promise.all(
    LANGS.map(async (lang) => {
      const { url } = post.versions[lang];
      const { status } = await fetch(url, { method: 'HEAD', redirect: 'manual' });
      return status === 200 ? undefined : `${url} -> ${status}`;
    }),
  );
  return checks.filter((c): c is string => c !== undefined);
}

/**
 * The text without its links, whitespace collapsed. Once a post goes out, X (through Buffer) keeps its links as t.co
 * links, and the same blog URL ends up in several posts, so what already went out is matched by the rest of the text.
 */
export const withoutLinks = (text: string): string => text.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();

export function withUtm(url: string, source: string): string {
  return `${url}?utm_source=${source}`;
}
