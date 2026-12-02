// Builds syndication/<key>.md from the texts João approved in republish/<key>/ (written by the
// republish-blog-post skill), and copies the LinkedIn carousel to public/syndication/<key>/.
// It copies the approved texts as they are: it only takes the post URL off the last line, because the
// publisher adds it back with its utm_source. Nothing is posted until the result is committed.
//
// Usage: npm run syndicate:build -- <key>
//
// Reads, from republish/<key>/:
//   x.md               ## Post EN (and ## Post PT, one block per link post), ## Fio EN (and ## Fio PT): the URL on the last line of each post and of the thread
//   short-posts.md     ## Bluesky: one block per language, the URL on the last line
//   linkedin.md        ## Post (the EN URL on the last line), ## Primeiro comentário, ## Título do documento, ## Formato
//   tabnews-devto.md   ## TabNews / ### Post (the footer after the last --- is dropped), ## Dev.to / ### Tags
//   instagram.md       ## Legenda, ## Alt text (one "NN: text" line per slide of carousel-pt/)
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readPost, readSyndication, type Post } from '../../src/lib/syndicate/post.ts';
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
    const thread = x.get(`Fio ${name}`);
    if (thread) {
      const last = thread.length - 1;
      const posts = thread.map((p, i) => (i === last ? withoutUrl(p, url, `x.md Fio ${name}, last post`) : p));
      out.push(section(`X Fio ${name}`, ...posts.map((p) => fenced(p))));
    }
  }
  return out;
}

function blueskySections(post: Post, short: Map<string, string[]>): string[] {
  return (short.get('Bluesky') ?? []).map((block) => {
    const lang = (['en', 'pt'] as const).find((l) => block.includes(post.versions[l].url));
    if (!lang) throw new Error('short-posts.md Bluesky: a block has neither the EN nor the PT post URL');
    return section(`Bluesky ${lang.toUpperCase()}`, fenced(withoutUrl(block, post.versions[lang].url, `short-posts.md Bluesky ${lang}`)));
  });
}

function linkedinSections(post: Post, linkedin: Map<string, string[]>): string[] {
  const format = linkedin.get('Formato')?.[0] ?? 'Format: document';
  if (!/document/i.test(format)) throw new Error(`linkedin.md: "${format}" is not automated, only the PDF document is. Post the image by hand, or set "Format: document".`);
  return [
    section('LinkedIn', fenced(withoutUrl(required(linkedin, 'Post', 'linkedin.md'), post.versions.en.url, 'linkedin.md Post'))),
    section('LinkedIn comentário', fenced(required(linkedin, 'Primeiro comentário', 'linkedin.md'))),
    section('LinkedIn documento', fenced(required(linkedin, 'Título do documento', 'linkedin.md'))),
  ];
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

function instagramSections(instagram: Map<string, string[]>): { sections: string[]; alts: string[] } {
  const lines = required(instagram, 'Alt text', 'instagram.md').split('\n').map((l) => l.trim()).filter(Boolean);
  const alts = lines.map((line, i) => {
    const match = line.match(/^(\d+):\s*(.+)$/);
    if (!match || Number(match[1]) !== i + 1) throw new Error(`instagram.md Alt text: line ${i + 1} must start with "${String(i + 1).padStart(2, '0')}:", found "${line}"`);
    return match[2];
  });
  return {
    sections: [section('Instagram', fenced(required(instagram, 'Legenda', 'instagram.md'))), section('Instagram alt', ...alts.map((a) => fenced(a)))],
    alts,
  };
}

// The Instagram API takes images from 4:5 (portrait) to 1.91:1 (landscape) and refuses 3:4, unlike the app.
const INSTAGRAM_MIN_RATIO = 4 / 5;
const INSTAGRAM_MAX_RATIO = 1.91;

/** Copies carousel-pt/NN.png to public/syndication/<key>/instagram/, one slide per alt text, in a size the API takes. */
async function copyInstagramSlides(key: string, alts: readonly string[]): Promise<void> {
  const from = join(REPUBLISH_DIR, key, 'carousel-pt');
  // The renderer names slides 01.png, 02.png...; the publisher builds the same names, so other names do not count.
  const slides = (await readdir(from)).filter((f) => /^\d{2}\.png$/.test(f)).sort();
  if (slides.length !== alts.length) throw new Error(`${from}: ${slides.length} slides, but instagram.md has ${alts.length} alt texts`);
  const to = join(PUBLIC_DIR, key, 'instagram');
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
const [x, short, linkedin, articles, instagramFile] = await Promise.all(
  ['x.md', 'short-posts.md', 'linkedin.md', 'tabnews-devto.md', 'instagram.md'].map((name) => republishFile(key, name)),
);
const instagram = instagramSections(instagramFile);
const file = join(SYNDICATION_DIR, `${key}.md`);
await writeFile(
  file,
  [
    `<!-- Built by npm run syndicate:build from republish/${key}/. Committing this file publishes the post. -->`,
    ...articleSections(post, articles),
    ...blueskySections(post, short),
    ...xSections(post, x),
    ...linkedinSections(post, linkedin),
    ...instagram.sections,
  ].join('\n\n') + '\n',
);
await mkdir(join(PUBLIC_DIR, key), { recursive: true });
await copyFile(join(REPUBLISH_DIR, key, 'carousel-en.pdf'), join(PUBLIC_DIR, key, 'carousel-en.pdf'));
await copyInstagramSlides(key, instagram.alts);
// Parsing it back proves the publisher reads the file the same way. A file it cannot read is removed,
// so it can never be committed and break every hourly run.
try {
  await readSyndication(fileSource, key);
} catch (error) {
  await rm(file);
  throw error;
}
console.log(`wrote ${file}, public/syndication/${key}/carousel-en.pdf and instagram/\nnext: npm run syndicate -- --dry-run ${key}`);
