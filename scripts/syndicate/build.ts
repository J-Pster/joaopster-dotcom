// Builds syndication/<key>.md from the texts João approved in republish/<key>/ (written by the
// republish-blog-post skill), and copies the LinkedIn carousels and the Instagram slides to public/syndication/<key>/.
// It copies the approved texts as they are: it only takes the post URL off the last line, because the
// publisher adds it back with its utm_source. Nothing is posted until the result is committed.
//
// Usage: npm run syndicate:build -- <key>
//
// Reads, from republish/<key>/:
//   x.md               ## Post EN (and ## Post PT): one block per short post, the URL on the last line of each.
//                      ## Fio EN 1, ## Fio EN 2... (and ## Fio PT N): one block per post of the thread, the URL on the last line of the last post.
//   short-posts.md     ## Bluesky: one block per short post (EN or PT), the URL on the last line of each.
//                      ## Bluesky Fio 1, ## Bluesky Fio 2...: one block per post of the thread, the URL on the last line of the last post.
//   linkedin.md        ## Carrossel N: ### Post (the EN URL on the last line), ### Primeiro comentário, ### Título do documento.
//                      ## Texto N: ### Post (the EN URL on the last line) and an optional ### Primeiro comentário.
//   tabnews-devto.md   ## TabNews / ### Post (the footer after the last --- is dropped), ## Dev.to / ### Tags
//   instagram.md       ## Carrossel N: ### Legenda, ### Alt text (one "NN: text" line per slide of carousel-pt(-N)/)
// and the files carousel-en.pdf, carousel-en-2.pdf (LinkedIn), carousel-pt/NN.png, carousel-pt-2/NN.png (Instagram, 4:5).
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { carouselPdfName, instagramDirName, readPost, readSyndication, type Post } from '../../src/lib/syndicate/post.ts';
import { jobsFor } from '../../src/lib/syndicate/run.ts';
import { fileSource, SYNDICATION_DIR } from './fileSource.ts';

const REPUBLISH_DIR = join(process.cwd(), 'republish');
const PUBLIC_DIR = join(process.cwd(), 'public', 'syndication');

/** `## A` and `## A / ### B` headings mapped to the contents of the fenced blocks under them. */
function blocksByHeading(source: string): Map<string, string[]> {
  const blocks = new Map<string, string[]>();
  let h2 = '';
  let path = '';
  let fence: string | undefined;
  let lines: string[] = [];
  for (const line of source.split(/\r?\n/)) {
    if (fence) {
      if (line.trim() === fence) {
        blocks.set(path, [...(blocks.get(path) ?? []), lines.join('\n').trim()]);
        fence = undefined;
        lines = [];
      } else {
        lines.push(line);
      }
      continue;
    }
    const heading = line.match(/^(##|###) (.+)$/);
    if (heading) {
      const title = heading[2].trim();
      if (heading[1] === '##') h2 = title;
      path = heading[1] === '##' ? title : `${h2} / ${title}`;
      continue;
    }
    fence = line.match(/^(`{3,}|~{3,})/)?.[1];
  }
  if (fence) throw new Error(`unclosed fenced block under "${path}"`);
  return blocks;
}

async function republishFile(key: string, name: string): Promise<Map<string, string[]>> {
  const file = join(REPUBLISH_DIR, key, name);
  try {
    return blocksByHeading(await readFile(file, 'utf8'));
  } catch (error) {
    throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function only(blocks: Map<string, string[]>, heading: string, file: string): string | undefined {
  const found = blocks.get(heading);
  if (found && found.length !== 1) throw new Error(`${file}: "${heading}" must have one block, has ${found.length}`);
  return found?.[0];
}

function required(blocks: Map<string, string[]>, heading: string, file: string): string {
  const block = only(blocks, heading, file);
  if (block === undefined) throw new Error(`${file}: missing "${heading}"`);
  return block;
}

/**
 * The numbers N of every `## <prefix> N` heading, which must run 1, 2, 3... with no gap. Another heading that starts
 * with the prefix is a typo that would silently drop a piece, so it fails loud.
 */
function numbered(blocks: Map<string, string[]>, prefix: string, file: string): number[] {
  const numbers = [...blocks.keys()]
    .filter((path) => !path.includes(' / ') && path.startsWith(`${prefix} `))
    .map((path) => {
      const n = path.slice(prefix.length + 1);
      if (!/^[1-9]\d*$/.test(n)) throw new Error(`${file}: "## ${path}" must be "## ${prefix} <number>"`);
      return Number(n);
    })
    .sort((a, b) => a - b);
  numbers.forEach((n, i) => {
    if (n !== i + 1) throw new Error(`${file}: "## ${prefix}" headings must be numbered 1, 2, 3... without a gap, found ${numbers.join(', ')}`);
  });
  return numbers;
}

/** The text without its last line, which must be the post URL alone (any utm query), as the publisher puts it back. */
function withoutUrl(text: string, url: string, where: string): string {
  const lines = text.trimEnd().split('\n');
  const last = lines.pop()?.trim() ?? '';
  if (!/^https:\/\/\S+$/.test(last) || last.split('?')[0] !== url) throw new Error(`${where}: the last line must be ${url} alone, found "${last}"`);
  return lines.join('\n').trim();
}

const fenced = (text: string, fence = '```'): string => `${fence}\n${text}\n${fence}`;

function section(title: string, ...blocks: string[]): string {
  return [`## ${title}`, ...blocks].join('\n\n');
}

function xSections(post: Post, x: Map<string, string[]>): string[] {
  const out: string[] = [];
  for (const [lang, name] of [['en', 'EN'], ['pt', 'PT']] as const) {
    const url = post.versions[lang].url;
    const links = x.get(`Post ${name}`) ?? [];
    if (links.length) out.push(section(`X ${name}`, ...links.map((p, i) => fenced(withoutUrl(p, url, `x.md Post ${name}, block ${i + 1}`)))));
    for (const n of numbered(x, `Fio ${name}`, 'x.md')) {
      const thread = x.get(`Fio ${name} ${n}`) ?? [];
      const last = thread.length - 1;
      const posts = thread.map((p, i) => (i === last ? withoutUrl(p, url, `x.md Fio ${name} ${n}, last post`) : p));
      out.push(section(`X Fio ${name}`, ...posts.map((p) => fenced(p))));
    }
  }
  return out;
}

/** The language of a Bluesky block, from the post URL on its last line. */
function blueskyLang(post: Post, block: string, where: string): 'en' | 'pt' {
  const lang = (['en', 'pt'] as const).find((l) => block.includes(post.versions[l].url));
  if (!lang) throw new Error(`${where}: the last post has neither the EN nor the PT post URL`);
  return lang;
}

function blueskySections(post: Post, short: Map<string, string[]>): string[] {
  const out: string[] = [];
  for (const [i, block] of (short.get('Bluesky') ?? []).entries()) {
    const where = `short-posts.md Bluesky, block ${i + 1}`;
    const lang = blueskyLang(post, block, where);
    out.push(section(`Bluesky ${lang.toUpperCase()}`, fenced(withoutUrl(block, post.versions[lang].url, where))));
  }
  for (const n of numbered(short, 'Bluesky Fio', 'short-posts.md')) {
    const thread = short.get(`Bluesky Fio ${n}`) ?? [];
    const where = `short-posts.md Bluesky Fio ${n}, last post`;
    const lang = blueskyLang(post, thread.at(-1) ?? '', where);
    const posts = thread.map((p, i) => (i === thread.length - 1 ? withoutUrl(p, post.versions[lang].url, where) : p));
    out.push(section(`Bluesky Fio ${lang.toUpperCase()}`, ...posts.map((p) => fenced(p))));
  }
  return out;
}

/** One LinkedIn section per `## Carrossel N` and `## Texto N`, as carousel 1, text 1, carousel 2, text 2. */
function linkedinSections(post: Post, linkedin: Map<string, string[]>): string[] {
  const file = 'linkedin.md';
  const url = post.versions.en.url;
  const carousels = numbered(linkedin, 'Carrossel', file);
  const texts = numbered(linkedin, 'Texto', file);
  const out: string[] = [];
  for (let i = 0; i < Math.max(carousels.length, texts.length); i++) {
    if (i < carousels.length) {
      const n = carousels[i];
      out.push(
        section(
          'LinkedIn carrossel',
          fenced(withoutUrl(required(linkedin, `Carrossel ${n} / Post`, file), url, `${file} Carrossel ${n} Post`)),
          fenced(required(linkedin, `Carrossel ${n} / Primeiro comentário`, file)),
          fenced(required(linkedin, `Carrossel ${n} / Título do documento`, file)),
        ),
      );
    }
    if (i < texts.length) {
      const n = texts[i];
      const comment = only(linkedin, `Texto ${n} / Primeiro comentário`, file);
      out.push(
        section(
          'LinkedIn texto',
          fenced(withoutUrl(required(linkedin, `Texto ${n} / Post`, file), url, `${file} Texto ${n} Post`)),
          ...(comment === undefined ? [] : [fenced(comment)]),
        ),
      );
    }
  }
  return out;
}

function articleSections(post: Post, articles: Map<string, string[]>): string[] {
  const summary = required(articles, 'TabNews / Post', 'tabnews-devto.md');
  // The publisher writes the footer with the three links, so the approved one is dropped. Only a tail
  // that holds the PT post URL is the footer: anything else after a --- is content and stays an error.
  const footer = summary.lastIndexOf('\n---\n');
  if (footer === -1 || !summary.slice(footer).includes(post.versions.pt.url)) {
    throw new Error('tabnews-devto.md TabNews / Post: it must end with --- and the footer with the three post links');
  }
  const body = summary.slice(0, footer).trim();
  const tags = required(articles, 'Dev.to / Tags', 'tabnews-devto.md').replace(/#/g, '');
  return [section('Dev.to', fenced(tags)), section('TabNews', fenced(body, '~~~~~'))];
}

interface InstagramCarousel {
  readonly n: number;
  readonly alts: readonly string[];
}

function instagramSections(instagram: Map<string, string[]>): { sections: string[]; carousels: InstagramCarousel[] } {
  const file = 'instagram.md';
  const carousels = numbered(instagram, 'Carrossel', file).map((n): InstagramCarousel => {
    const lines = required(instagram, `Carrossel ${n} / Alt text`, file).split('\n').map((l) => l.trim()).filter(Boolean);
    const alts = lines.map((line, i) => {
      const match = line.match(/^(\d+):\s*(.+)$/);
      if (!match || Number(match[1]) !== i + 1) {
        throw new Error(`${file} Carrossel ${n} Alt text: line ${i + 1} must start with "${String(i + 1).padStart(2, '0')}:", found "${line}"`);
      }
      return match[2];
    });
    return { n, alts };
  });
  return {
    sections: carousels.map(({ n, alts }) =>
      section('Instagram', fenced(required(instagram, `Carrossel ${n} / Legenda`, file)), ...alts.map((a) => fenced(a))),
    ),
    carousels,
  };
}

// The Instagram API takes images from 4:5 (portrait) to 1.91:1 (landscape) and refuses 3:4, unlike the app.
const INSTAGRAM_MIN_RATIO = 4 / 5;
const INSTAGRAM_MAX_RATIO = 1.91;

/** The source folder of Instagram carousel `n`: carousel-pt for the first, carousel-pt-N for the next ones. */
const instagramSourceDir = (n: number): string => (n === 1 ? 'carousel-pt' : `carousel-pt-${n}`);

/** Copies carousel-pt(-N)/NN.png to public/syndication/<key>/instagram(-N)/, one slide per alt text, in a size the API takes. */
async function copyInstagramSlides(key: string, { n, alts }: InstagramCarousel): Promise<void> {
  const from = join(REPUBLISH_DIR, key, instagramSourceDir(n));
  // The renderer names slides 01.png, 02.png...; the publisher builds the same names, so other names do not count.
  const slides = (await readdir(from)).filter((f) => /^\d{2}\.png$/.test(f)).sort();
  if (slides.length !== alts.length) throw new Error(`${from}: ${slides.length} slides, but instagram.md Carrossel ${n} has ${alts.length} alt texts`);
  const to = join(PUBLIC_DIR, key, instagramDirName(n));
  await rm(to, { recursive: true, force: true });
  await mkdir(to, { recursive: true });
  for (const slide of slides) {
    const png = await readFile(join(from, slide));
    // A PNG's IHDR holds the width and the height at bytes 16 and 20.
    const ratio = png.readUInt32BE(16) / png.readUInt32BE(20);
    if (ratio < INSTAGRAM_MIN_RATIO - 0.001 || ratio > INSTAGRAM_MAX_RATIO) {
      throw new Error(`${from}/${slide}: ${png.readUInt32BE(16)}x${png.readUInt32BE(20)} is outside 4:5 to 1.91:1, render it with "format": "4:5"`);
    }
    await writeFile(join(to, slide), png);
  }
}

const key = process.argv[2];
if (!key) throw new Error('usage: npm run syndicate:build -- <key>');
const post = await readPost(fileSource, key);
const [x, short, linkedinFile, articles, instagramFile] = await Promise.all(
  ['x.md', 'short-posts.md', 'linkedin.md', 'tabnews-devto.md', 'instagram.md'].map((name) => republishFile(key, name)),
);
const linkedin = linkedinSections(post, linkedinFile);
const instagram = instagramSections(instagramFile);
const file = join(SYNDICATION_DIR, `${key}.md`);
await writeFile(
  file,
  [
    `<!-- Built by npm run syndicate:build from republish/${key}/. Committing this file publishes the post. -->`,
    ...articleSections(post, articles),
    ...blueskySections(post, short),
    ...xSections(post, x),
    ...linkedin,
    ...instagram.sections,
  ].join('\n\n') + '\n',
);
await mkdir(join(PUBLIC_DIR, key), { recursive: true });
const carouselNumbers = numbered(linkedinFile, 'Carrossel', 'linkedin.md');
for (const n of carouselNumbers) await copyFile(join(REPUBLISH_DIR, key, carouselPdfName(n)), join(PUBLIC_DIR, key, carouselPdfName(n)));
for (const carousel of instagram.carousels) await copyInstagramSlides(key, carousel);
// Parsing it back and building every piece proves the publisher reads the file the same way and that every text
// fits its platform (Bluesky graphemes, X length...). A file that fails is removed, so it is never committed and
// never blocks the post's other pieces on the hourly run.
try {
  const texts = await readSyndication(fileSource, key);
  if (!texts) throw new Error(`${file} was not written`);
  jobsFor(post, texts, true);
} catch (error) {
  await rm(file);
  throw error;
}
console.log(
  `wrote ${file}, ${carouselNumbers.length} LinkedIn carousel PDF(s) and ${instagram.carousels.length} Instagram carousel(s) in public/syndication/${key}/\nnext: npm run syndicate -- --dry-run ${key}`,
);
