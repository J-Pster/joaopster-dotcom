// Reads one blog post in its three languages and the texts João approved for each platform.
//
// The texts live in syndication/<key>.md (key = the post's file name), committed with the post.
// Each platform has its own `## ` heading with one fenced block under it (a thread has one block per
// post). A heading present means "publish there", a heading absent means "not on this platform":
//
//   ## Dev.to              tags, comma separated (up to 4, lowercase letters and digits). The body is the EN post.
//   ## TabNews             the PT summary in markdown, fenced with ~~~~ (it holds code blocks). The script adds the footer.
//   ## Bluesky PT          the PT text, without the link. The script adds the PT URL as the last line.
//   ## Bluesky EN          the same in English.
//   ## X PT / ## X EN      the X link posts, one block each, without the link. The script adds the URL as the last line.
//                          Each one goes out on its own day, so the post shows up in For You more than once.
//   ## X Fio PT / EN       the X thread, one block per post. The script adds the URL to the last post.
//   ## LinkedIn            the EN post text, without the link. The script adds the EN URL as the last line.
//   ## LinkedIn comentário the first comment, exactly as it goes out (an extra fact plus the PT and ES links).
//   ## LinkedIn documento  the title of the carousel PDF, which must be at public/syndication/<key>/carousel-en.pdf.
//   ## Instagram           the PT caption, exactly as it goes out (Instagram has no links in captions: "link na bio").
//   ## Instagram alt       the alt text of each slide, one block per slide, in order. The slides must be at
//                          public/syndication/<key>/instagram/01.png, 02.png...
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

export interface Syndication {
  readonly devto?: { readonly tags: readonly string[] };
  readonly tabnews?: { readonly body: string };
  readonly bluesky: Partial<Readonly<Record<'pt' | 'en', string>>>;
  readonly x: Partial<Readonly<Record<'pt' | 'en', XTexts>>>;
  readonly linkedin?: LinkedinTexts;
  readonly instagram?: InstagramTexts;
}

export interface InstagramTexts {
  readonly caption: string;
  /** One per slide, in order: slide N is public/syndication/<key>/instagram/NN.png. */
  readonly alts: readonly string[];
}

export interface LinkedinTexts {
  readonly text: string;
  readonly comment: string;
  readonly documentTitle?: string;
}

export interface XTexts {
  /** The link posts, in the order they go out. Empty when the language has only a thread. */
  readonly posts: readonly string[];
  readonly thread?: readonly string[];
}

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

const SINGLE = ['Dev.to', 'TabNews', 'Bluesky PT', 'Bluesky EN', 'LinkedIn', 'LinkedIn comentário', 'LinkedIn documento', 'Instagram'] as const;
const THREADS = ['X PT', 'X EN', 'X Fio PT', 'X Fio EN', 'Instagram alt'] as const;
const SECTIONS: readonly string[] = [...SINGLE, ...THREADS];
type Section = (typeof SINGLE)[number] | (typeof THREADS)[number];

/** Splits the file into its `## ` sections, each holding the contents of its fenced blocks. */
function fencedSections(source: string, file: string): Map<Section, string[]> {
  const sections = new Map<Section, string[]>();
  let heading: Section | undefined;
  let fence: string | undefined;
  let block: string[] = [];
  for (const line of source.split(/\r?\n/)) {
    if (fence) {
      if (line.trim() === fence) {
        if (!heading) throw new Error(`${file}: fenced block outside a known heading`);
        const blocks = sections.get(heading) ?? [];
        if (blocks.length && (SINGLE as readonly string[]).includes(heading)) {
          throw new Error(`${file}: "${heading}" has more than one block`);
        }
        sections.set(heading, [...blocks, block.join('\n').trim()]);
        fence = undefined;
        block = [];
      } else {
        block.push(line);
      }
      continue;
    }
    const title = line.match(/^## (.+)$/)?.[1].trim();
    if (title !== undefined) {
      if (!SECTIONS.includes(title)) {
        throw new Error(`${file}: unknown heading "## ${title}" (known: ${SECTIONS.join(', ')})`);
      }
      heading = title as Section;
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

/** The approved texts for the post, or undefined when the post has no syndication file (not opted in). */
export async function readSyndication(source: Source, key: string): Promise<Syndication | undefined> {
  const file = `syndication/${key}.md`;
  const text = await source.syndication(key);
  if (text === undefined) return undefined;
  const sections = fencedSections(text, file);
  const one = (section: (typeof SINGLE)[number]): string | undefined => sections.get(section)?.[0];
  const thread = (section: 'X Fio PT' | 'X Fio EN'): readonly string[] | undefined => {
    const posts = sections.get(section);
    if (posts && posts.length < 2) throw new Error(`${file}: "${section}" needs at least 2 posts, one block each`);
    return posts;
  };
  // X refuses a post identical to a recent one, and Buffer matches what it already has by text.
  const xPosts = (section: 'X PT' | 'X EN'): readonly string[] => {
    const posts = sections.get(section) ?? [];
    if (new Set(posts).size !== posts.length) throw new Error(`${file}: "${section}" has two identical posts`);
    return posts;
  };
  const tags = one('Dev.to');
  const tabnews = one('TabNews');
  const linkedin = one('LinkedIn');
  const comment = one('LinkedIn comentário');
  const documentTitle = one('LinkedIn documento');
  if (linkedin !== undefined && comment === undefined) throw new Error(`${file}: "LinkedIn" needs a "LinkedIn comentário"`);
  if (linkedin === undefined && (comment !== undefined || documentTitle !== undefined)) {
    throw new Error(`${file}: "LinkedIn comentário" and "LinkedIn documento" need a "LinkedIn" text`);
  }
  const caption = one('Instagram');
  const alts = sections.get('Instagram alt');
  if ((caption === undefined) !== (alts === undefined)) throw new Error(`${file}: "Instagram" and "Instagram alt" go together`);
  // The Instagram API takes 2 to 10 items in a carousel (the app takes 20, the API does not).
  if (alts && (alts.length < 2 || alts.length > 10)) throw new Error(`${file}: "Instagram alt" needs 2 to 10 slides, has ${alts.length}`);
  return {
    devto: tags === undefined ? undefined : { tags: parseTags(tags, file) },
    tabnews: tabnews === undefined ? undefined : { body: tabnews },
    bluesky: { pt: one('Bluesky PT'), en: one('Bluesky EN') },
    x: {
      pt: { posts: xPosts('X PT'), thread: thread('X Fio PT') },
      en: { posts: xPosts('X EN'), thread: thread('X Fio EN') },
    },
    linkedin: linkedin === undefined || comment === undefined ? undefined : { text: linkedin, comment, documentTitle },
    instagram: caption === undefined || alts === undefined ? undefined : { caption, alts },
  };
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

export function withUtm(url: string, source: string): string {
  return `${url}?utm_source=${source}`;
}
